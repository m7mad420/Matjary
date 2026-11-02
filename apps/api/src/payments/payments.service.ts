import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { DbOrder, DbPayment } from '@matjary/database';
import type { PaymentIntentResult } from '@matjary/integrations-contracts';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { MarketingService } from '../marketing/marketing.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly entitlements: EntitlementsService,
    private readonly whatsapp: WhatsappService,
    private readonly notifications: NotificationsService,
    private readonly marketing: MarketingService,
  ) {}

  /**
   * Connects merchant's own Paymob API keys encrypted in KMS Envelope Vault with credential validation (FR-PAY-010, NFR-SEC-007).
   */
  async connectPaymob(
    storeId: string,
    actorId: string,
    input: {
      apiKey: string;
      integrationIdCard: string;
      integrationIdWallet?: string;
      hmacSecret: string;
      iframeId?: string;
    },
  ) {
    const store = this.database.getStoreOrThrow(storeId);
    this.entitlements.assertOnlinePaymentsAllowed(storeId);

    if (!input.hmacSecret || input.hmacSecret.trim().length < 8) {
      throw new BadRequestException('Paymob HMAC secret must be at least 8 characters');
    }

    const gw = this.database.adapters.getPaymentGateway('paymob');
    const valid = await gw.validateCredentials(input.apiKey, input.integrationIdCard);
    if (!valid) {
      throw new BadRequestException('Invalid Paymob API key or integration ID');
    }

    const encrypted = this.database.db.vault.encrypt(storeId, 'psp:paymob', {
      apiKey: input.apiKey.trim(),
      integrationIdCard: input.integrationIdCard.trim(),
      integrationIdWallet: input.integrationIdWallet?.trim(),
      hmacSecret: input.hmacSecret.trim(),
      iframeId: input.iframeId?.trim(),
    });
    this.database.db.credentials.set(`${storeId}:psp:paymob`, encrypted);

    store.settings.onlineCardEnabled = true;
    store.settings.mobileWalletEnabled = true;
    store.checklist.paymentConfigured = true;
    store.updatedAt = new Date().toISOString();

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'payments.paymob_connected',
      entity: 'integration',
      entityId: `${storeId}:psp:paymob`,
      after: { provider: 'paymob', integrationIdCard: input.integrationIdCard },
    });

    return {
      connected: true,
      provider: 'paymob',
      onlineCardEnabled: store.settings.onlineCardEnabled,
      mobileWalletEnabled: store.settings.mobileWalletEnabled,
    };
  }

  /**
   * Prepares online payment intent BEFORE stock is committed so if PSP is down,
   * order creation cleanly advises fallback to COD without locking stock (NFR-AVL-006).
   */
  async createOnlineIntentOrThrow(params: {
    storeId: string;
    orderId: string;
    amountPiasters: number;
    method: 'card' | 'wallet' | 'fawry';
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
  }): Promise<PaymentIntentResult> {
    this.entitlements.assertOnlinePaymentsAllowed(params.storeId);
    const store = this.database.getStoreOrThrow(params.storeId);
    const gw = this.database.adapters.getPaymentGateway('paymob');

    try {
      return await gw.createPaymentIntent({
        storeId: params.storeId,
        orderId: params.orderId,
        amountPiasters: params.amountPiasters,
        currency: 'EGP',
        method: params.method,
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        customerEmail: params.customerEmail,
        redirectUrl: `https://${store.subdomain}.matjary.com/checkout/callback?orderId=${params.orderId}`,
      });
    } catch (err) {
      throw new ServiceUnavailableException({
        code: 'ONLINE_PSP_UNAVAILABLE',
        reason: err instanceof Error ? err.message : 'Payment gateway outage',
        fallbackAvailable: store.settings.codEnabled ? ['cod'] : [],
        messageAr: 'خدمة الدفع الإلكتروني غير متاحة حالياً، يمكنك إتمام الطلب بالدفع عند الاستلام (COD).',
        messageEn: 'Online payment gateway is temporarily unavailable. Cash on Delivery (COD) remains available.',
      });
    }
  }

  recordOrderPayment(params: {
    storeId: string;
    order: DbOrder;
    intent?: PaymentIntentResult;
  }): DbPayment {
    const { storeId, order, intent } = params;
    let provider = 'cod';
    let providerRef = `cod_${order.orderNumber}`;
    let status: DbPayment['status'] = 'pending';

    if (order.paymentMethod === 'instapay_manual') {
      provider = 'instapay';
      providerRef = `instapay_${order.orderNumber}`;
      status = 'awaiting_manual_verification';
    } else if (intent) {
      provider = 'paymob';
      providerRef = intent.providerRef;
      status = 'pending';
    }

    const payment: DbPayment = {
      id: intent?.paymentId ?? randomUUID(),
      storeId,
      orderId: order.id,
      method: order.paymentMethod,
      provider,
      providerRef,
      amountPiasters: order.totalPiasters,
      refundedPiasters: 0,
      status,
      checkoutUrl: intent?.checkoutUrl ?? intent?.iframeUrl,
      processedEventIds: [],
      createdAt: new Date().toISOString(),
    };
    this.database.db.payments.set(payment.id, payment);
    return payment;
  }

  /**
   * Customer uploads InstaPay transfer receipt URL (FR-PAY-008).
   */
  uploadInstapayReceipt(storeId: string, orderId: string, receiptUrl: string) {
    if (!/^https?:\/\/\S+$/i.test(receiptUrl)) {
      throw new BadRequestException('Invalid receipt URL');
    }
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    if (order.paymentMethod !== 'instapay_manual') {
      throw new BadRequestException('Order does not use InstaPay manual payment');
    }

    order.instapayReceiptUrl = receiptUrl;
    order.paymentStatus = 'awaiting_manual_verification';
    order.updatedAt = new Date().toISOString();
    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'customer',
      notes: `InstaPay receipt uploaded: ${receiptUrl}`,
      createdAt: order.updatedAt,
    });

    return { orderId: order.id, instapayReceiptUrl: receiptUrl, paymentStatus: order.paymentStatus };
  }

  /**
   * Merchant confirms or rejects manual InstaPay payment (FR-PAY-008).
   */
  async verifyInstapayPayment(
    storeId: string,
    actorId: string,
    orderId: string,
    approved: boolean,
    notes?: string,
  ) {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    const payment = this.findPaymentByOrder(storeId, order.id);
    if (!payment || order.paymentMethod !== 'instapay_manual') {
      throw new BadRequestException('InstaPay payment record not found for order');
    }

    const now = new Date().toISOString();
    if (approved) {
      payment.status = 'paid';
      order.paymentStatus = 'paid';
      const prev = order.status;
      if (order.status === 'pending_payment' || order.status === 'new') {
        order.status = 'confirmed';
      }
      order.reservationExpiresAt = undefined;
      order.updatedAt = now;
      order.events.push({
        id: randomUUID(),
        fromStatus: prev,
        toStatus: order.status,
        actorType: 'merchant',
        actorId,
        notes: notes ?? 'InstaPay receipt verified by merchant',
        createdAt: now,
      });
      await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_placed');
    } else {
      payment.status = 'failed';
      order.paymentStatus = 'failed';
      order.updatedAt = now;
      order.events.push({
        id: randomUUID(),
        fromStatus: order.status,
        toStatus: order.status,
        actorType: 'merchant',
        actorId,
        notes: notes ?? 'InstaPay receipt rejected by merchant',
        createdAt: now,
      });
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: approved ? 'payments.instapay_approved' : 'payments.instapay_rejected',
      entity: 'payment',
      entityId: payment.id,
      after: { orderId: order.id, status: payment.status },
    });

    return { order, payment };
  }

  /**
   * HMAC-SHA512 verified, idempotent Paymob webhook callback reconciliation (FR-PAY-012, COM-003).
   */
  async handlePaymobWebhook(rawPayload: string, hmacSignature: string, explicitStoreId?: string) {
    const parsed = JSON.parse(rawPayload) as {
      eventId: string;
      storeId?: string;
      orderId?: string;
      providerRef: string;
      success: boolean;
      amountPiasters: number;
    };

    const payment = this.findPaymentByProviderRef(parsed.providerRef, parsed.orderId);
    if (!payment) {
      throw new NotFoundException(`Payment for providerRef '${parsed.providerRef}' not found`);
    }

    const storeId = explicitStoreId ?? parsed.storeId ?? payment.storeId;
    const hmacSecret = this.resolvePaymobHmacSecret(storeId);
    const gw = this.database.adapters.getPaymentGateway('paymob');

    if (!hmacSignature || !gw.verifyWebhookSignature(rawPayload, hmacSignature, hmacSecret)) {
      throw new UnauthorizedException('Invalid Paymob HMAC-SHA512 webhook signature');
    }

    // Strict Idempotency Check (FR-PAY-012)
    if (payment.processedEventIds.includes(parsed.eventId)) {
      return {
        idempotentDuplicate: true,
        paymentId: payment.id,
        status: payment.status,
      };
    }

    payment.processedEventIds.push(parsed.eventId);
    const order = this.database.db.orders.get(payment.orderId);
    if (!order) {
      throw new NotFoundException('Associated order not found');
    }

    const now = new Date().toISOString();
    if (parsed.success) {
      payment.status = 'paid';
      order.paymentStatus = 'paid';
      order.reservationExpiresAt = undefined;
      const prev = order.status;
      if (order.status === 'pending_payment' || order.status === 'new') {
        order.status = 'confirmed';
      }
      order.updatedAt = now;
      order.events.push({
        id: randomUUID(),
        fromStatus: prev,
        toStatus: order.status,
        actorType: 'psp_paymob',
        notes: `Online payment confirmed via Paymob (${payment.providerRef})`,
        createdAt: now,
      });

      this.marketing.enqueueMetaCapiEvent(storeId, 'Purchase', {
        eventId: `purchase_${order.id}`,
        customerPhone: order.customerPhone,
        valuePiasters: order.totalPiasters,
        contentIds: order.items.map((i) => i.productId),
      });
      await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_placed');
      await this.notifications.notifyMerchant({
        storeId,
        event: 'new_order',
        titleAr: `تم دفع الطلب #${order.orderNumber} إلكترونياً`,
        titleEn: `Order #${order.orderNumber} Paid Online`,
        bodyAr: `تم تحصيل مبلغ ${(order.totalPiasters / 100).toFixed(2)} ج.م عبر Paymob`,
        bodyEn: `Collected EGP ${(order.totalPiasters / 100).toFixed(2)} via Paymob`,
        payload: { orderId: order.id, paymentId: payment.id },
      });
    } else {
      payment.status = 'failed';
      order.paymentStatus = 'failed';
      order.updatedAt = now;
      order.events.push({
        id: randomUUID(),
        fromStatus: order.status,
        toStatus: order.status,
        actorType: 'psp_paymob',
        notes: `Online payment attempt failed (${payment.providerRef})`,
        createdAt: now,
      });
    }

    return {
      idempotentDuplicate: false,
      paymentId: payment.id,
      status: payment.status,
      orderStatus: order.status,
      paymentStatus: order.paymentStatus,
    };
  }

  /**
   * Full and partial refunds via Paymob API or manual refund record (FR-PAY-014).
   */
  async refundOrderPayment(
    storeId: string,
    actorId: string,
    orderId: string,
    amountPiasters?: number,
    reason?: string,
  ) {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    const payment = this.findPaymentByOrder(storeId, order.id);
    if (!payment) {
      throw new NotFoundException('Payment record not found for order');
    }

    if (
      payment.status !== 'paid' &&
      payment.status !== 'partially_refunded' &&
      order.paymentStatus !== 'cod_collected'
    ) {
      throw new ConflictException(`Cannot refund payment in status '${payment.status}'`);
    }

    const refundable = payment.amountPiasters - payment.refundedPiasters;
    const refundAmount = amountPiasters ?? refundable;
    if (!Number.isInteger(refundAmount) || refundAmount <= 0 || refundAmount > refundable) {
      throw new BadRequestException(
        `Invalid refund amount ${refundAmount} piasters (max refundable: ${refundable})`,
      );
    }

    let refundId = `manual_rfnd_${randomUUID().slice(0, 8)}`;
    if (payment.provider === 'paymob') {
      const gw = this.database.adapters.getPaymentGateway('paymob');
      const res = await gw.refundPayment(payment.providerRef, refundAmount);
      refundId = res.refundId;
    }

    payment.refundedPiasters += refundAmount;
    const isFull = payment.refundedPiasters >= payment.amountPiasters;
    payment.status = isFull ? 'refunded' : 'partially_refunded';
    order.paymentStatus = isFull ? 'refunded' : 'partially_refunded';
    order.updatedAt = new Date().toISOString();

    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'merchant',
      actorId,
      notes: `${isFull ? 'Full' : 'Partial'} refund of ${(refundAmount / 100).toFixed(2)} EGP (${refundId})${reason ? `: ${reason}` : ''}`,
      createdAt: order.updatedAt,
    });

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: isFull ? 'payments.refund_full' : 'payments.refund_partial',
      entity: 'payment',
      entityId: payment.id,
      reason,
      after: { refundAmount, refundedTotal: payment.refundedPiasters, refundId },
    });

    return {
      refundId,
      refundedAmountPiasters: refundAmount,
      totalRefundedPiasters: payment.refundedPiasters,
      status: payment.status,
    };
  }

  findPaymentByOrder(storeId: string, orderId: string): DbPayment | undefined {
    return this.database.db
      .filterByTenant(storeId, this.database.db.payments.values())
      .find((p) => p.orderId === orderId);
  }

  listPayments(storeId: string): DbPayment[] {
    return this.database.db.filterByTenant(storeId, this.database.db.payments.values());
  }

  private findPaymentByProviderRef(providerRef: string, orderId?: string): DbPayment | undefined {
    for (const p of this.database.db.payments.values()) {
      if (p.providerRef === providerRef) return p;
      if (orderId && p.orderId === orderId) return p;
    }
    return undefined;
  }

  private resolvePaymobHmacSecret(storeId: string): string {
    const enc = this.database.db.credentials.get(`${storeId}:psp:paymob`);
    if (enc) {
      const dec = this.database.db.vault.decrypt(enc);
      if (typeof dec.hmacSecret === 'string' && dec.hmacSecret) {
        return dec.hmacSecret;
      }
    }
    return this.database.globalConfig.platformPaymobHmacSecret;
  }
}
