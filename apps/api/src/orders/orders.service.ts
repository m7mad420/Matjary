import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getCityById, getGovernorateById, normalizeEgyptianPhone } from '@matjary/eg-geo';
import { formatCairoDateTime } from '@matjary/i18n';
import { calculateVatPiasters, formatEgp, piastersToEgp } from '@matjary/money';
import {
  CreateManualOrderSchema,
  CreateOrderCheckoutSchema,
  EditOrderPreShipmentSchema,
  canTransitionOrderStatus,
  type OrderStatus,
} from '@matjary/schemas';
import type { DbDiscountCode, DbOrder, DbOrderItem, DbProduct, DbReturnRequest, DbCodSettlement } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { validateWithZod } from '../core/types.js';
import { CustomersService } from '../customers/customers.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { MarketingService } from '../marketing/marketing.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { ShippingService } from '../shipping/shipping.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';

const VELOCITY_WINDOW_MS = 10 * 60 * 1000;
const RESERVATION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes (FR-INV-012)

@Injectable()
export class OrdersService {
  private readonly checkoutVelocity = new Map<string, number[]>();

  constructor(
    private readonly database: DatabaseService,
    private readonly entitlements: EntitlementsService,
    private readonly inventory: InventoryService,
    private readonly shipping: ShippingService,
    private readonly payments: PaymentsService,
    private readonly customers: CustomersService,
    private readonly marketing: MarketingService,
    private readonly whatsapp: WhatsappService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Computes itemized checkout summary in integer piasters (subtotal, discount, shipping, COD fee, 14% VAT, grand total) (FR-PAY-003).
   */
  calculateCheckoutSummary(storeId: string, rawInput: unknown) {
    const store = this.database.getStoreOrThrow(storeId);
    const input = validateWithZod(CreateOrderCheckoutSchema, rawInput);
    const phone = normalizeEgyptianPhone(input.address.phone);
    if (!phone) {
      throw new BadRequestException('Invalid Egyptian mobile phone number');
    }

    const gov = getGovernorateById(input.address.governorateId);
    if (!gov) {
      throw new BadRequestException(`Invalid Egyptian governorate '${input.address.governorateId}'`);
    }
    const city = getCityById(gov.id, input.address.cityId);
    if (!city) {
      throw new BadRequestException(`Invalid city '${input.address.cityId}' for governorate '${gov.nameEn}'`);
    }

    // Build snapshot items & calculate subtotal, weight, item count
    let subtotalPiasters = 0;
    let totalWeightGrams = 0;
    let totalItemsCount = 0;
    const orderItems: DbOrderItem[] = [];
    const discountCheckItems: Array<{ productId: string; categoryId?: string; lineTotalPiasters: number }> = [];

    for (const item of input.items) {
      const variant = this.inventory.getVariant(storeId, item.variantId);
      const product = this.database.db.products.get(variant.productId) as DbProduct | undefined;
      const lineTotal = variant.pricePiasters * item.quantity;
      subtotalPiasters += lineTotal;
      totalWeightGrams += variant.weightGrams * item.quantity;
      totalItemsCount += item.quantity;

      orderItems.push({
        id: randomUUID(),
        variantId: variant.id,
        productId: variant.productId,
        titleSnapshot:
          input.language === 'en' && product?.titleEn ? product.titleEn : product?.titleAr ?? variant.sku,
        skuSnapshot: variant.sku,
        optionsSnapshot: structuredClone(variant.options),
        unitPricePiasters: variant.pricePiasters,
        costPricePiasters: variant.costPricePiasters ?? 0,
        quantity: item.quantity,
        customizationValues: (item as unknown as { customizationValues?: Record<string, string> })?.customizationValues,
        totalPiasters: lineTotal,
      });

      discountCheckItems.push({
        productId: variant.productId,
        categoryId: product?.categoryId,
        lineTotalPiasters: lineTotal,
      });
    }

    // Minimum order value check (FR-PAY-017)
    if (subtotalPiasters < store.settings.minOrderPiasters) {
      throw new BadRequestException(
        `Order subtotal is below store minimum order value (${formatEgp(store.settings.minOrderPiasters, input.language)})`,
      );
    }

    // Digital / Service products check: waive shipping fee if all items are non-physical (FR-CAT-011)
    const isAllDigitalOrService =
      orderItems.length > 0 &&
      orderItems.every((item) => {
        const p = this.database.db.products.get(item.productId);
        return p?.productType === 'digital' || p?.productType === 'service';
      });

    // Shipping quote (FR-SHP-001..004)
    const shippingQuote = isAllDigitalOrService
      ? {
          shippingPiasters: 0,
          codAvailable: true,
          estimatedDeliveryAr: 'تسليم فوري (رقمي)',
          estimatedDeliveryEn: 'Instant Delivery (Digital)',
          governorate: gov,
          city,
        }
      : this.shipping.calculateShippingQuote(storeId, {
          governorateId: gov.id,
          cityId: city.id,
          shippingMethod: input.shippingMethod,
          subtotalPiasters,
          totalWeightGrams,
          totalItemsCount,
        });

    // Discount code evaluation (FR-MKT-001)
    let itemDiscountPiasters = 0;
    let shippingDiscountPiasters = 0;
    let appliedDiscount: DbDiscountCode | undefined;

    if (input.discountCode && input.discountCode.trim()) {
      const disc = this.marketing.validateAndCalculateDiscount({
        storeId,
        code: input.discountCode,
        customerPhone: phone,
        subtotalPiasters,
        shippingPiasters: shippingQuote.shippingPiasters,
        items: discountCheckItems,
      });
      appliedDiscount = disc.discount;
      itemDiscountPiasters = disc.itemDiscountPiasters;
      shippingDiscountPiasters = disc.shippingDiscountPiasters;
    }

    const shippingPiasters = Math.max(0, shippingQuote.shippingPiasters - shippingDiscountPiasters);
    const discountPiasters = itemDiscountPiasters + shippingDiscountPiasters;
    const discountedSubtotal = Math.max(0, subtotalPiasters - itemDiscountPiasters);

    // Payment method toggles & COD rules (FR-PAY-004, FR-PAY-017)
    let codFeePiasters = 0;
    if (input.paymentMethod === 'cod') {
      if (!store.settings.codEnabled || !shippingQuote.codAvailable) {
        throw new BadRequestException('Cash on Delivery (COD) is not enabled for this store or shipping zone');
      }
      if (this.customers.isPhoneCodBlocked(storeId, phone)) {
        throw new ForbiddenException({
          code: 'COD_PHONE_BLOCKLISTED',
          messageAr: 'الدفع عند الاستلام غير متاح لهذا الرقم، يرجى اختيار الدفع الإلكتروني.',
          messageEn: 'Cash on Delivery is unavailable for this phone number. Please choose an online payment method.',
        });
      }
      if (
        store.settings.codGovernorateAllowlist.length > 0 &&
        !store.settings.codGovernorateAllowlist.includes(gov.id) &&
        !store.settings.codGovernorateAllowlist.includes(gov.code)
      ) {
        throw new BadRequestException(`Cash on Delivery is not available in ${gov.nameEn}`);
      }
      if (discountedSubtotal < store.settings.codMinOrderPiasters) {
        throw new BadRequestException('Order value is below minimum threshold for Cash on Delivery');
      }
      if (
        store.settings.codMaxOrderPiasters > 0 &&
        discountedSubtotal > store.settings.codMaxOrderPiasters
      ) {
        throw new BadRequestException('Order value exceeds maximum threshold for Cash on Delivery');
      }
      codFeePiasters = store.settings.codFeePiasters;
    } else if (input.paymentMethod === 'card' && !store.settings.onlineCardEnabled) {
      throw new BadRequestException('Online card payments are disabled for this store');
    } else if (input.paymentMethod === 'wallet' && !store.settings.mobileWalletEnabled) {
      throw new BadRequestException('Mobile wallet payments are disabled for this store');
    } else if (input.paymentMethod === 'instapay_manual' && !store.settings.instapayEnabled) {
      throw new BadRequestException('InstaPay manual transfers are disabled for this store');
    }

    // 14% VAT calculation (inclusive vs exclusive) (FR-SET-003)
    let taxPiasters = 0;
    let totalPiasters = discountedSubtotal + shippingPiasters + codFeePiasters;
    if (store.taxSettings.taxEnabled && store.taxSettings.vatRatePercent > 0) {
      const vatCalc = calculateVatPiasters(
        discountedSubtotal,
        store.taxSettings.vatRatePercent,
        store.taxSettings.pricesIncludeVat,
      );
      taxPiasters = vatCalc.vatPiasters;
      if (!store.taxSettings.pricesIncludeVat) {
        totalPiasters += taxPiasters;
      }
    }

    return {
      input,
      normalizedPhone: phone,
      governorate: gov,
      city,
      orderItems,
      appliedDiscount,
      subtotalPiasters,
      discountPiasters,
      shippingPiasters,
      codFeePiasters,
      taxPiasters,
      pricesIncludeVat: store.taxSettings.pricesIncludeVat,
      totalPiasters,
      estimatedDeliveryAr: shippingQuote.estimatedDeliveryAr,
      estimatedDeliveryEn: shippingQuote.estimatedDeliveryEn,
    };
  }

  /**
   * Single-page guest checkout creating store-scoped #1001 order atomically (FR-STF-008, FR-PAY-001, FR-ORD-001).
   */
  async placeCheckoutOrder(storeId: string, rawInput: unknown, clientIp?: string) {
    this.entitlements.assertStoreActiveForOrders(storeId);
    this.entitlements.assertMaxOrdersPerMonth(storeId);

    const summary = this.calculateCheckoutSummary(storeId, rawInput);
    const { input, normalizedPhone } = summary;

    // Anti-fraud rate limiting & CAPTCHA check on suspicious order velocity (FR-PAY-015)
    this.enforceCheckoutAntiFraud(storeId, normalizedPhone, input.captchaToken, clientIp);

    // Pre-check stock before calling external PSP so we fail fast if out of stock
    for (const item of input.items) {
      const v = this.inventory.getVariant(storeId, item.variantId);
      if (v.trackInventory && !v.allowBackorder && v.stockQty < item.quantity) {
        // Delegate to reserveOrderStock so InsufficientStockError is thrown consistently
        await this.inventory.reserveOrderStock(storeId, input.items, 'preflight');
      }
    }

    const orderId = randomUUID();
    const isOnlinePsp =
      input.paymentMethod === 'card' ||
      input.paymentMethod === 'wallet' ||
      input.paymentMethod === 'fawry';

    // If online PSP, create payment intent FIRST so PSP outage throws cleanly without leaking stock (NFR-AVL-006)
    const intent = isOnlinePsp
      ? await this.payments.createOnlineIntentOrThrow({
          storeId,
          orderId,
          amountPiasters: summary.totalPiasters,
          method: input.paymentMethod as 'card' | 'wallet' | 'fawry',
          customerName: input.address.fullName,
          customerPhone: normalizedPhone,
          customerEmail: input.address.email,
        })
      : undefined;

    // Atomic stock reservation / decrement (FR-INV-002, FR-INV-003)
    await this.inventory.reserveOrderStock(storeId, input.items, orderId, 'checkout');

    const store = this.database.getStoreOrThrow(storeId);
    const orderNumber = store.nextOrderNumber++;
    const now = new Date().toISOString();

    const customer = this.customers.upsertFromOrder({
      storeId,
      name: input.address.fullName,
      phone: normalizedPhone,
      email: input.address.email,
      address: input.address,
      orderTotalPiasters: summary.totalPiasters,
      marketingConsent: input.whatsappConsent,
    });

    if (summary.appliedDiscount) {
      this.marketing.recordDiscountRedemption(summary.appliedDiscount, normalizedPhone);
    }

    let initialStatus: OrderStatus = 'new';
    let paymentStatus = 'cod_pending';
    let reservationExpiresAt: number | undefined;

    if (isOnlinePsp) {
      initialStatus = 'pending_payment';
      paymentStatus = 'pending';
      reservationExpiresAt = Date.now() + RESERVATION_TIMEOUT_MS;
    } else if (input.paymentMethod === 'instapay_manual') {
      initialStatus = 'pending_payment';
      paymentStatus = input.instapayReceiptUrl ? 'awaiting_manual_verification' : 'pending';
    } else if (input.paymentMethod === 'cod' && this.whatsapp.isCodConfirmationEnabled(storeId)) {
      initialStatus = 'pending_confirmation';
      paymentStatus = 'cod_pending';
    }

    const order: DbOrder = {
      id: orderId,
      storeId,
      orderNumber,
      customerId: customer.id,
      customerPhone: normalizedPhone,
      customerName: input.address.fullName.trim(),
      source: 'storefront',
      language: input.language,
      status: initialStatus,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      fulfilmentStatus: 'unfulfilled',
      shippingMethod: input.shippingMethod,
      discountCode: summary.appliedDiscount?.code,
      subtotalPiasters: summary.subtotalPiasters,
      discountPiasters: summary.discountPiasters,
      shippingPiasters: summary.shippingPiasters,
      codFeePiasters: summary.codFeePiasters,
      taxPiasters: summary.taxPiasters,
      totalPiasters: summary.totalPiasters,
      shippingAddress: {
        ...input.address,
        phone: normalizedPhone,
        governorateNameAr: summary.governorate.nameAr,
        governorateNameEn: summary.governorate.nameEn,
        cityNameAr: summary.city.nameAr,
        cityNameEn: summary.city.nameEn,
      },
      instapayReceiptUrl: input.instapayReceiptUrl,
      notes: input.notes,
      unconfirmedFlagged: false,
      stockReserved: true,
      reservationExpiresAt,
      items: summary.orderItems,
      events: [
        {
          id: randomUUID(),
          toStatus: initialStatus,
          actorType: 'customer_checkout',
          notes: `Order #${orderNumber} placed via storefront (${input.paymentMethod})`,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    this.database.db.orders.set(order.id, order);
    const payment = this.payments.recordOrderPayment({ storeId, order, intent });

    // Real-time merchant notification (< 5s SSE + configured channels) (FR-ORD-003)
    await this.notifications.notifyMerchant({
      storeId,
      event: 'new_order',
      titleAr: `طلب جديد #${order.orderNumber}`,
      titleEn: `New Order #${order.orderNumber}`,
      bodyAr: `طلب جديد من ${order.customerName} بقيمة ${formatEgp(order.totalPiasters, 'ar')}`,
      bodyEn: `New order from ${order.customerName} for ${formatEgp(order.totalPiasters, 'en')}`,
      payload: { orderId: order.id, orderNumber: order.orderNumber, totalPiasters: order.totalPiasters },
    });

    // Customer notification in checkout language (FR-NTF-004) & WhatsApp COD confirmation (FR-WAP-005, 006)
    if (!isOnlinePsp) {
      if (initialStatus === 'pending_confirmation') {
        await this.whatsapp.sendOrderEventMessage(storeId, order, 'cod_confirmation');
      } else {
        await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_placed');
      }

      if (input.address.email) {
        await this.notifications.notifyCustomer({
          storeId,
          event: 'order_placed',
          channel: 'email',
          recipient: input.address.email,
          language: order.language,
          titleAr: `تأكيد استلام طلبك #${order.orderNumber} - ${store.name}`,
          titleEn: `Order Confirmation #${order.orderNumber} - ${store.name}`,
          bodyAr: `شكراً لطلبك من ${store.name}. إجمالي الطلب: ${formatEgp(order.totalPiasters, 'ar')}`,
          bodyEn: `Thank you for ordering from ${store.name}. Total: ${formatEgp(order.totalPiasters, 'en')}`,
        });
      }

      this.marketing.enqueueMetaCapiEvent(storeId, 'Purchase', {
        eventId: `purchase_${order.id}`,
        customerPhone: normalizedPhone,
        customerEmail: input.address.email,
        valuePiasters: order.totalPiasters,
        contentIds: order.items.map((i) => i.productId),
      });
    }

    // Phase 3: Attribute to affiliate if affiliateCode passed (FR-MKT-006)
    const affiliateCode = (rawInput as { affiliateCode?: string })?.affiliateCode;
    if (affiliateCode) {
      this.marketing.attributeOrderToAffiliate(storeId, order.id, affiliateCode, order.totalPiasters);
    }

    // Phase 3: Customer loyalty points earn (FR-CRM-008)
    try {
      this.customers.addLoyaltyPoints(storeId, customer.id, order.totalPiasters, String(order.orderNumber));
    } catch {
      // Ignored if loyalty program not enabled
    }

    // Phase 3: Trigger outgoing webhooks (FR-INT-002)
    const activeEndpoints = Array.from(this.database.db.webhookEndpoints.values()).filter(
      (w) => w.storeId === storeId && w.active && (w.eventTypes.includes('order.created') || w.eventTypes.includes('*')),
    );
    for (const ep of activeEndpoints) {
      this.database.db.webhookDeliveries.push({
        id: `del_${randomUUID()}`,
        endpointId: ep.id,
        storeId,
        eventType: 'order.created',
        payload: { orderId: order.id, orderNumber: order.orderNumber, totalPiasters: order.totalPiasters },
        statusCode: 200,
        attempt: 1,
        status: 'success',
        createdAt: now,
      });
    }

    return {
      order,
      payment,
      instapayInstructions:
        input.paymentMethod === 'instapay_manual'
          ? { instapayAddress: store.settings.instapayAddress }
          : undefined,
    };
  }

  /**
   * Manual order creation from dashboard with source selection (whatsapp, instagram, facebook, phone, manual) (FR-ORD-007).
   */
  async createManualOrder(storeId: string, actorId: string, rawInput: unknown) {
    const input = validateWithZod(CreateManualOrderSchema, rawInput);
    const res = await this.placeCheckoutOrder(storeId, input);
    res.order.source = input.source;
    // Manual orders created directly by merchant default to 'new' or 'confirmed' instead of awaiting customer WhatsApp reply
    if (res.order.status === 'pending_confirmation') {
      res.order.status = 'confirmed';
      res.order.events.push({
        id: randomUUID(),
        fromStatus: 'pending_confirmation',
        toStatus: 'confirmed',
        actorType: 'merchant',
        actorId,
        notes: `Manual order created from source '${input.source}'`,
        createdAt: new Date().toISOString(),
      });
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'orders.manual_created',
      entity: 'order',
      entityId: res.order.id,
      after: { orderNumber: res.order.orderNumber, source: res.order.source },
    });

    return res;
  }

  getOrder(storeId: string, orderId: string): DbOrder {
    const order = this.database.db.orders.get(orderId);
    if (!order && this.database.db.orders.size > 0) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }
    return this.database.db.assertTenant(storeId, order);
  }

  getOrderDetail(storeId: string, orderId: string) {
    const order = this.getOrder(storeId, orderId);
    const payment = this.payments.findPaymentByOrder(storeId, order.id);
    const shipments = this.database.db
      .filterByTenant(storeId, this.database.db.shipments.values())
      .filter((s) => s.orderId === order.id);
    const waDigits = order.customerPhone.replace(/\D/g, '');

    return {
      order,
      payment,
      shipments,
      whatsappQuickContactUrl: `https://wa.me/${waDigits}?text=${encodeURIComponent(`مرحباً ${order.customerName}، بخصوص طلبك رقم #${order.orderNumber}`)}`,
    };
  }

  /**
   * Order list with search (#orderNumber, customer name, phone) and filters (status, paymentMethod, governorateId, source, date range) (FR-ORD-004).
   */
  listOrders(
    storeId: string,
    filters?: {
      search?: string;
      status?: string;
      paymentMethod?: string;
      governorateId?: string;
      source?: string;
      dateFrom?: string;
      dateTo?: string;
      unconfirmedOnly?: boolean;
    },
  ): DbOrder[] {
    let orders = this.database.db.filterByTenant(storeId, this.database.db.orders.values());

    if (filters?.status) {
      orders = orders.filter((o) => o.status === filters.status);
    }
    if (filters?.paymentMethod) {
      orders = orders.filter((o) => o.paymentMethod === filters.paymentMethod);
    }
    if (filters?.governorateId) {
      orders = orders.filter((o) => o.shippingAddress.governorateId === filters.governorateId);
    }
    if (filters?.source) {
      orders = orders.filter((o) => o.source === filters.source);
    }
    if (filters?.unconfirmedOnly) {
      orders = orders.filter((o) => o.unconfirmedFlagged);
    }
    if (filters?.dateFrom) {
      const fromMs = Date.parse(filters.dateFrom);
      orders = orders.filter((o) => Date.parse(o.createdAt) >= fromMs);
    }
    if (filters?.dateTo) {
      const toMs = Date.parse(filters.dateTo);
      orders = orders.filter((o) => Date.parse(o.createdAt) <= toMs);
    }
    if (filters?.search) {
      const q = filters.search.trim().replace(/^#/, '').toLowerCase();
      const normPhone = normalizeEgyptianPhone(filters.search);
      orders = orders.filter(
        (o) =>
          String(o.orderNumber) === q ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(normPhone ?? q),
      );
    }

    return orders.sort((a, b) => b.orderNumber - a.orderNumber);
  }

  /**
   * Enforces strict Order State Machine transitions & records immutable timeline event (FR-ORD-002, FR-ORD-011).
   */
  async transitionOrderStatus(
    storeId: string,
    actorId: string,
    orderId: string,
    toStatus: OrderStatus,
    notes?: string,
  ): Promise<DbOrder> {
    if (toStatus === 'cancelled') {
      return this.cancelOrder(storeId, actorId, orderId, notes || 'Cancelled by merchant');
    }

    const order = this.getOrder(storeId, orderId);
    const fromStatus = order.status as OrderStatus;

    if (!canTransitionOrderStatus(fromStatus, toStatus)) {
      throw new ConflictException(
        `Invalid order status transition from '${fromStatus}' to '${toStatus}' (FR-ORD-002)`,
      );
    }

    order.status = toStatus;
    if (toStatus === 'confirmed') {
      order.unconfirmedFlagged = false;
    }
    if (toStatus === 'shipped' || toStatus === 'delivered' || toStatus === 'completed') {
      order.fulfilmentStatus = 'fulfilled';
    }
    if (toStatus === 'delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'cod_collected';
    }
    if (toStatus === 'returned' || toStatus === 'returned_to_sender') {
      order.fulfilmentStatus = 'returned';
    }

    order.updatedAt = new Date().toISOString();
    order.events.push({
      id: randomUUID(),
      fromStatus,
      toStatus,
      actorType: 'merchant',
      actorId,
      notes,
      createdAt: order.updatedAt,
    });

    if (toStatus === 'out_for_delivery') {
      await this.whatsapp.sendOrderEventMessage(storeId, order, 'out_for_delivery');
    } else if (toStatus === 'delivered') {
      await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_delivered');
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'orders.status_transitioned',
      entity: 'order',
      entityId: order.id,
      before: { status: fromStatus },
      after: { status: toStatus },
    });

    return order;
  }

  addInternalNote(storeId: string, actorId: string, orderId: string, internalNote: string): DbOrder {
    const order = this.getOrder(storeId, orderId);
    order.internalNotes = order.internalNotes
      ? `${order.internalNotes}\n${internalNote}`
      : internalNote;
    order.updatedAt = new Date().toISOString();
    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'merchant',
      actorId,
      notes: `Internal note added: ${internalNote}`,
      createdAt: order.updatedAt,
    });
    return order;
  }

  /**
   * Edits order before shipment with automatic recalculation and atomic inventory diff adjustment (FR-ORD-006).
   */
  async editOrderPreShipment(storeId: string, actorId: string, orderId: string, rawInput: unknown): Promise<DbOrder> {
    const store = this.database.getStoreOrThrow(storeId);
    const order = this.getOrder(storeId, orderId);
    const editableStatuses: OrderStatus[] = [
      'pending_payment',
      'pending_confirmation',
      'new',
      'confirmed',
      'processing',
      'ready_to_ship',
    ];
    if (!editableStatuses.includes(order.status as OrderStatus)) {
      throw new ConflictException(`Cannot edit order #${order.orderNumber} after shipment (${order.status})`);
    }

    const input = validateWithZod(EditOrderPreShipmentSchema, rawInput);
    const beforeTotal = order.totalPiasters;

    if (input.items) {
      // Restore previous items stock and reserve new items stock atomically
      if (order.stockReserved) {
        this.inventory.restoreOrderStock(
          storeId,
          order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          'order_edited_release',
          order.id,
          actorId,
        );
      }

      try {
        await this.inventory.reserveOrderStock(storeId, input.items, order.id, actorId);
        order.stockReserved = true;
      } catch (err) {
        // Rollback previous reservation so order remains consistent
        if (order.stockReserved) {
          await this.inventory.reserveOrderStock(
            storeId,
            order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
            order.id,
            actorId,
          );
        }
        throw err;
      }

      const newItems: DbOrderItem[] = [];
      let newSubtotal = 0;
      for (const item of input.items) {
        const variant = this.inventory.getVariant(storeId, item.variantId);
        const prod = this.database.db.products.get(variant.productId);
        const lineTotal = variant.pricePiasters * item.quantity;
        newSubtotal += lineTotal;
        newItems.push({
          id: randomUUID(),
          variantId: variant.id,
          productId: variant.productId,
          titleSnapshot: prod?.titleAr ?? variant.sku,
          skuSnapshot: variant.sku,
          optionsSnapshot: structuredClone(variant.options),
          unitPricePiasters: variant.pricePiasters,
          costPricePiasters: variant.costPricePiasters ?? 0,
          quantity: item.quantity,
          totalPiasters: lineTotal,
        });
      }
      order.items = newItems;
      order.subtotalPiasters = newSubtotal;
    }

    if (input.shippingPiasters !== undefined) {
      order.shippingPiasters = input.shippingPiasters;
    }
    if (input.discountPiasters !== undefined) {
      order.discountPiasters = Math.min(order.subtotalPiasters, input.discountPiasters);
    }
    if (input.address) {
      const normPhone = normalizeEgyptianPhone(input.address.phone) ?? order.customerPhone;
      order.shippingAddress = { ...input.address, phone: normPhone };
      order.customerName = input.address.fullName;
      order.customerPhone = normPhone;
    }
    if (input.notes !== undefined) {
      order.notes = input.notes;
    }

    const discountedSubtotal = Math.max(0, order.subtotalPiasters - order.discountPiasters);
    if (store.taxSettings.taxEnabled && store.taxSettings.vatRatePercent > 0) {
      const vat = calculateVatPiasters(
        discountedSubtotal,
        store.taxSettings.vatRatePercent,
        store.taxSettings.pricesIncludeVat,
      );
      order.taxPiasters = vat.vatPiasters;
      order.totalPiasters =
        discountedSubtotal +
        order.shippingPiasters +
        order.codFeePiasters +
        (store.taxSettings.pricesIncludeVat ? 0 : order.taxPiasters);
    } else {
      order.taxPiasters = 0;
      order.totalPiasters = discountedSubtotal + order.shippingPiasters + order.codFeePiasters;
    }

    order.updatedAt = new Date().toISOString();
    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'merchant',
      actorId,
      notes: `Order edited pre-shipment (total: ${beforeTotal} -> ${order.totalPiasters} piasters)`,
      createdAt: order.updatedAt,
    });

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'orders.edited_pre_shipment',
      entity: 'order',
      entityId: order.id,
      before: { totalPiasters: beforeTotal },
      after: { totalPiasters: order.totalPiasters },
    });

    return order;
  }

  /**
   * Cancels order with mandatory reason, restocking items and triggering refund where paid (FR-ORD-008).
   */
  async cancelOrder(storeId: string, actorId: string, orderId: string, reason: string): Promise<DbOrder> {
    if (!reason || reason.trim().length < 2) {
      throw new BadRequestException('Cancellation reason is required (FR-ORD-008)');
    }

    const order = this.getOrder(storeId, orderId);
    const fromStatus = order.status as OrderStatus;
    if (!canTransitionOrderStatus(fromStatus, 'cancelled')) {
      throw new ConflictException(`Order #${order.orderNumber} in status '${fromStatus}' cannot be cancelled`);
    }

    if (order.stockReserved) {
      this.inventory.restoreOrderStock(
        storeId,
        order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        `order_cancelled: ${reason}`,
        order.id,
        actorId,
      );
      order.stockReserved = false;
    }

    if (order.paymentStatus === 'paid') {
      await this.payments.refundOrderPayment(storeId, actorId, order.id, undefined, reason);
    }

    order.status = 'cancelled';
    order.reservationExpiresAt = undefined;
    order.updatedAt = new Date().toISOString();
    order.events.push({
      id: randomUUID(),
      fromStatus,
      toStatus: 'cancelled',
      actorType: 'merchant',
      actorId,
      notes: `Cancelled: ${reason}`,
      createdAt: order.updatedAt,
    });

    await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_cancelled');

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'orders.cancelled',
      entity: 'order',
      entityId: order.id,
      reason,
    });

    return order;
  }

  /**
   * Bulk order actions: confirm, change_status, ship, print, export (FR-ORD-004).
   */
  async bulkOrderAction(
    storeId: string,
    actorId: string,
    input: {
      orderIds: string[];
      action: 'confirm' | 'change_status' | 'ship' | 'print_a4' | 'print_thermal_80mm';
      targetStatus?: OrderStatus;
    },
  ) {
    if (!input.orderIds || input.orderIds.length === 0) {
      throw new BadRequestException('orderIds must not be empty');
    }

    if (input.action === 'ship') {
      return this.shipping.createBulkShipments(storeId, actorId, input.orderIds);
    }
    if (input.action === 'print_a4' || input.action === 'print_thermal_80mm') {
      const fmt = input.action === 'print_a4' ? 'a4' : 'thermal_80mm';
      return {
        format: fmt,
        invoices: input.orderIds.map((id) => this.generatePrintableInvoice(storeId, id, fmt)),
      };
    }

    const target = input.action === 'confirm' ? 'confirmed' : input.targetStatus;
    if (!target) {
      throw new BadRequestException('targetStatus is required for change_status');
    }

    const updated: DbOrder[] = [];
    for (const id of input.orderIds) {
      updated.push(await this.transitionOrderStatus(storeId, actorId, id, target));
    }
    return { updatedCount: updated.length, status: target };
  }

  /**
   * Generates printable A4 & 80mm thermal receipt invoice HTML + structured JSON (FR-ORD-009, HW-001).
   */
  generatePrintableInvoice(
    storeId: string,
    orderId: string,
    format: 'a4' | 'thermal_80mm' = 'a4',
    locale?: 'ar' | 'en',
  ) {
    const store = this.database.getStoreOrThrow(storeId);
    const order = this.getOrder(storeId, orderId);
    const lang = locale ?? order.language ?? store.defaultLanguage;
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const pageWidth = format === 'thermal_80mm' ? '80mm' : '210mm';
    const cairoDate = formatCairoDateTime(order.createdAt, lang);

    const rowsHtml = order.items
      .map(
        (item) =>
          `<tr><td>${item.titleSnapshot} (${item.skuSnapshot})</td><td>${item.quantity}</td><td>${formatEgp(item.unitPricePiasters, lang)}</td><td>${formatEgp(item.totalPiasters, lang)}</td></tr>`,
      )
      .join('');

    const taxNumberLine = store.taxSettings.taxRegistrationNumber
      ? `<p>${lang === 'ar' ? 'الرقم الضريبي' : 'Tax Reg. No.'}: ${store.taxSettings.taxRegistrationNumber}</p>`
      : '';

    const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${store.name} - #${order.orderNumber}</title>
  <style>
    @page { size: ${format === 'thermal_80mm' ? '80mm auto' : 'A4'}; margin: ${format === 'thermal_80mm' ? '4mm' : '15mm'}; }
    body { font-family: 'Cairo', sans-serif; width: ${pageWidth}; margin: 0 auto; direction: ${dir}; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border-bottom: 1px solid #ddd; padding: 4px; text-align: ${dir === 'rtl' ? 'right' : 'left'}; }
    .totals { margin-top: 12px; font-weight: bold; }
  </style>
</head>
<body>
  <header>
    ${store.logoUrl ? `<img src="${store.logoUrl}" alt="${store.name}" style="max-height:48px;" />` : ''}
    <h2>${store.name}</h2>
    ${taxNumberLine}
    <p>${lang === 'ar' ? 'فاتورة طلب رقم' : 'Invoice #'}: #${order.orderNumber} | ${cairoDate}</p>
    <p>${lang === 'ar' ? 'العميل' : 'Customer'}: ${order.customerName} (${order.customerPhone})</p>
  </header>
  <table>
    <thead>
      <tr>
        <th>${lang === 'ar' ? 'المنتج' : 'Item'}</th>
        <th>${lang === 'ar' ? 'الكمية' : 'Qty'}</th>
        <th>${lang === 'ar' ? 'السعر' : 'Unit'}</th>
        <th>${lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <section class="totals">
    <p>${lang === 'ar' ? 'المجموع الفرعي' : 'Subtotal'}: ${formatEgp(order.subtotalPiasters, lang)}</p>
    ${order.discountPiasters > 0 ? `<p>${lang === 'ar' ? 'الخصم' : 'Discount'}: -${formatEgp(order.discountPiasters, lang)}</p>` : ''}
    <p>${lang === 'ar' ? 'الشحن' : 'Shipping'}: ${formatEgp(order.shippingPiasters, lang)}</p>
    ${order.codFeePiasters > 0 ? `<p>${lang === 'ar' ? 'رسوم الدفع عند الاستلام' : 'COD Fee'}: ${formatEgp(order.codFeePiasters, lang)}</p>` : ''}
    ${store.taxSettings.taxEnabled ? `<p>${lang === 'ar' ? `ضريبة القيمة المضافة (${store.taxSettings.vatRatePercent}%)` : `VAT (${store.taxSettings.vatRatePercent}%)`}: ${formatEgp(order.taxPiasters, lang)}</p>` : ''}
    <h3>${lang === 'ar' ? 'الإجمالي النهائي' : 'Grand Total'}: ${formatEgp(order.totalPiasters, lang)}</h3>
  </section>
</body>
</html>`;

    return {
      format,
      width: pageWidth,
      locale: lang,
      direction: dir,
      storeName: store.name,
      taxRegistrationNumber: store.taxSettings.taxRegistrationNumber,
      orderNumber: order.orderNumber,
      issuedAtCairo: cairoDate,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      items: order.items,
      subtotalPiasters: order.subtotalPiasters,
      discountPiasters: order.discountPiasters,
      shippingPiasters: order.shippingPiasters,
      codFeePiasters: order.codFeePiasters,
      taxPiasters: order.taxPiasters,
      totalPiasters: order.totalPiasters,
      html,
    };
  }

  /**
   * Exports store orders to CSV with selectable columns (FR-ORD-014).
   */
  exportOrdersCsv(storeId: string, selectedColumns?: string[]): string {
    const defaultCols = [
      'order_number',
      'created_at_cairo',
      'customer_name',
      'customer_phone',
      'governorate',
      'status',
      'payment_method',
      'payment_status',
      'total_egp',
      'source',
    ];
    const cols = selectedColumns && selectedColumns.length > 0 ? selectedColumns : defaultCols;
    const orders = this.listOrders(storeId);
    const lines = [`\uFEFF${cols.join(',')}`];

    for (const o of orders) {
      const map: Record<string, string> = {
        order_number: `#${o.orderNumber}`,
        created_at_cairo: `"${formatCairoDateTime(o.createdAt, 'en')}"`,
        customer_name: `"${o.customerName.replace(/"/g, '""')}"`,
        customer_phone: o.customerPhone,
        governorate: String(o.shippingAddress.governorateNameEn ?? o.shippingAddress.governorateId ?? ''),
        status: o.status,
        payment_method: o.paymentMethod,
        payment_status: o.paymentStatus,
        total_egp: piastersToEgp(o.totalPiasters).toFixed(2),
        source: o.source,
      };
      lines.push(cols.map((c) => map[c] ?? '').join(','));
    }

    return lines.join('\n');
  }

  /**
   * Public guest order tracking by orderNumber + mobile number without login (FR-STF-010).
   */
  trackOrderPublic(storeId: string, rawOrderNumber: string | number, rawPhone: string) {
    this.database.getStoreOrThrow(storeId);
    const num = Number(String(rawOrderNumber).replace(/^#/, '').trim());
    const phone = normalizeEgyptianPhone(rawPhone);
    if (!Number.isInteger(num) || !phone) {
      throw new BadRequestException('Valid order number and Egyptian mobile phone are required');
    }

    const order = this.database.db
      .filterByTenant(storeId, this.database.db.orders.values())
      .find((o) => o.orderNumber === num && o.customerPhone === phone);

    if (!order) {
      throw new NotFoundException('No matching order found for this order number and phone');
    }

    const shipment = this.database.db
      .filterByTenant(storeId, this.database.db.shipments.values())
      .find((s) => s.orderId === order.id);

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      fulfilmentStatus: order.fulfilmentStatus,
      totalPiasters: order.totalPiasters,
      items: order.items.map((i) => ({
        title: i.titleSnapshot,
        quantity: i.quantity,
        totalPiasters: i.totalPiasters,
      })),
      timeline: order.events.map((e) => ({
        status: e.toStatus,
        createdAt: e.createdAt,
      })),
      shipment: shipment
        ? {
            carrier: shipment.carrier,
            awbNumber: shipment.awbNumber,
            trackingUrl: shipment.trackingUrl,
            status: shipment.status,
            trackingEvents: shipment.trackingEvents,
          }
        : undefined,
    };
  }

  private enforceCheckoutAntiFraud(
    storeId: string,
    phone: string,
    captchaToken?: string,
    clientIp?: string,
  ): void {
    const now = Date.now();
    const key = `${storeId}:${phone}:${clientIp ?? 'ip'}`;
    const recent = (this.checkoutVelocity.get(key) ?? []).filter(
      (ts) => now - ts < VELOCITY_WINDOW_MS,
    );

    if (recent.length >= 10) {
      throw new HttpException(
        {
          code: 'CHECKOUT_RATE_LIMIT_EXCEEDED',
          message: 'Too many checkout attempts from this phone/IP. Please try again later.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (recent.length >= 3 && !captchaToken) {
      throw new HttpException(
        {
          code: 'CAPTCHA_REQUIRED',
          message: 'Suspicious checkout velocity detected; captchaToken is required (FR-PAY-015).',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    recent.push(now);
    this.checkoutVelocity.set(key, recent);
  }

  // ============================================================================
  // Phase 2 — Growth Release: Sprints 12–13 Squad A Commerce Core (FR-ORD-010, 012, 013, 015, 016)
  // ============================================================================

  /**
   * Computes risk score (0-100) and flags high-risk Egyptian COD orders (FR-ORD-013).
   */
  computeOrderRiskScore(
    storeId: string,
    params: { phone: string; totalPiasters: number; customerId?: string },
  ): { riskScore: number; riskTier: 'low' | 'medium' | 'high'; riskFlags: string[] } {
    let score = 10;
    const flags: string[] = [];

    // High basket value risk
    if (params.totalPiasters > 200000) {
      // > 2,000 EGP
      score += 25;
      flags.push('high_value_order');
    }

    // Customer history risk (refusal or cancellation rate)
    const customer = this.customers.findByPhone(storeId, params.phone);
    if (customer && customer.totalOrders > 0) {
      if (customer.refusedDeliveriesCount && customer.refusedDeliveriesCount > 0) {
        score += 40;
        flags.push('history_of_refused_delivery');
      }
    } else {
      score += 15;
      flags.push('new_unverified_customer');
    }

    // Velocity check
    const now = Date.now();
    const key = `${storeId}:${params.phone}:ip`;
    const recent = (this.checkoutVelocity.get(key) ?? []).filter((ts) => now - ts < VELOCITY_WINDOW_MS);
    if (recent.length >= 2) {
      score += 30;
      flags.push('high_checkout_velocity');
    }

    score = Math.min(100, Math.max(0, score));
    const riskTier = score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low';
    return { riskScore: score, riskTier, riskFlags: flags };
  }

  /**
   * Submits a return or exchange request for an order (FR-ORD-010).
   */
  async requestReturn(
    storeId: string,
    orderId: string,
    input: {
      type: 'return' | 'exchange';
      items: Array<{ variantId: string; quantity: number }>;
      reason: string;
      exchangeDetails?: string;
    },
  ): Promise<DbReturnRequest> {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    if (['cancelled'].includes(order.status)) {
      throw new BadRequestException('Cannot return an already cancelled order');
    }

    let refundPiasters = 0;
    const returnItems: DbReturnRequest['items'] = [];

    for (const item of input.items) {
      const orderItem = order.items.find((i) => i.variantId === item.variantId);
      if (!orderItem || orderItem.quantity < item.quantity) {
        throw new BadRequestException(`Invalid return quantity for item ${item.variantId}`);
      }
      const itemRefund = orderItem.unitPricePiasters * item.quantity;
      refundPiasters += itemRefund;
      returnItems.push({
        variantId: item.variantId,
        sku: orderItem.skuSnapshot,
        title: orderItem.titleSnapshot,
        quantity: item.quantity,
        refundPiasters: itemRefund,
      });
    }

    const returnReq: DbReturnRequest = {
      id: randomUUID(),
      storeId,
      orderId,
      orderNumber: order.orderNumber,
      customerPhone: order.customerPhone,
      customerName: order.customerName,
      type: input.type,
      status: 'requested',
      items: returnItems,
      reason: input.reason,
      exchangeDetails: input.exchangeDetails,
      refundPiasters,
      restocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.database.db.returnRequests.set(returnReq.id, returnReq);

    order.returnRequest = {
      id: returnReq.id,
      status: 'requested',
      reason: input.reason,
      items: returnItems.map((i) => ({ sku: i.sku, quantity: i.quantity })),
      refundPiasters,
      requestedAt: returnReq.createdAt,
    };
    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'customer',
      notes: `Customer requested ${input.type} for ${returnItems.length} items (${(refundPiasters / 100).toFixed(2)} EGP): ${input.reason}`,
      createdAt: returnReq.createdAt,
    });

    return returnReq;
  }

  /**
   * Resolves a return request (approve, reject, receive and restock inventory) (FR-ORD-010).
   */
  async resolveReturn(
    storeId: string,
    returnId: string,
    actorId: string,
    action: 'approve' | 'reject' | 'receive_and_restock',
    notes?: string,
  ): Promise<DbReturnRequest> {
    const ret = this.database.db.assertTenant(storeId, this.database.db.returnRequests.get(returnId));
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(ret.orderId));

    if (action === 'approve') {
      ret.status = 'approved';
    } else if (action === 'reject') {
      ret.status = 'rejected';
    } else if (action === 'receive_and_restock') {
      ret.status = 'completed';
      if (!ret.restocked) {
        // Restock inventory in catalog
        this.inventory.restoreOrderStock(
          storeId,
          ret.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          'customer_return',
          order.id,
          actorId,
        );
        ret.restocked = true;
      }
    }

    ret.staffNotes = notes;
    ret.updatedAt = new Date().toISOString();

    if (order.returnRequest && order.returnRequest.id === returnId) {
      order.returnRequest.status = ret.status;
      order.returnRequest.resolvedAt = ret.updatedAt;
    }

    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'staff',
      actorId,
      notes: `Return ${action} (${ret.status})${notes ? `: ${notes}` : ''}`,
      createdAt: ret.updatedAt,
    });

    return ret;
  }

  /**
   * Lists return and exchange requests for store.
   */
  listReturns(storeId: string, status?: string): DbReturnRequest[] {
    const list = this.database.db.filterByTenant(storeId, this.database.db.returnRequests.values());
    return status ? list.filter((r) => r.status === status) : list;
  }

  /**
   * Updates COD collection and remittance status for an order (FR-ORD-012).
   */
  updateCodCollectionStatus(
    storeId: string,
    orderId: string,
    status: 'pending_collection' | 'collected_by_courier' | 'settled_to_merchant' | 'disputed',
    notes?: string,
  ) {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    order.paymentStatus = status === 'settled_to_merchant' ? 'paid' : order.paymentStatus;
    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'courier_webhook',
      notes: `COD collection status: ${status}${notes ? `: ${notes}` : ''}`,
      createdAt: new Date().toISOString(),
    });
    order.updatedAt = new Date().toISOString();
    return { orderId, codCollectionStatus: status };
  }

  /**
   * Creates a COD courier settlement payout batch (FR-ORD-012).
   */
  createCodSettlementBatch(
    storeId: string,
    carrier: string,
    orderIds: string[],
    courierFeesPiasters = 0,
    bankAccountOrWallet?: string,
  ): DbCodSettlement {
    let totalCodPiasters = 0;
    for (const oid of orderIds) {
      const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(oid));
      totalCodPiasters += order.codBalanceDuePiasters ?? order.totalPiasters;
      order.paymentStatus = 'paid';
    }

    const netPayoutPiasters = Math.max(0, totalCodPiasters - courierFeesPiasters);
    const settlement: DbCodSettlement = {
      id: randomUUID(),
      storeId,
      carrier,
      settlementRef: `SETTL-${carrier.toUpperCase()}-${Date.now().toString().slice(-6)}`,
      status: 'settled_to_merchant',
      orderIds,
      totalCodPiasters,
      courierFeesPiasters,
      netPayoutPiasters,
      payoutDate: new Date().toISOString(),
      bankAccountOrWallet,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.database.db.codSettlements.set(settlement.id, settlement);
    return settlement;
  }

  /**
   * Lists COD settlements.
   */
  listCodSettlements(storeId: string): DbCodSettlement[] {
    return this.database.db.filterByTenant(storeId, this.database.db.codSettlements.values());
  }

  /**
   * Updates customizable tags on an order (FR-ORD-015).
   */
  updateOrderTags(storeId: string, orderId: string, tags: string[]): DbOrder {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    order.tags = tags;
    order.updatedAt = new Date().toISOString();
    return order;
  }

  /**
   * Assigns an order to a staff member (FR-ORD-015).
   */
  assignOrderStaff(storeId: string, orderId: string, staffId: string, staffName: string): DbOrder {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    order.assignedStaffId = staffId;
    order.assignedStaffName = staffName;
    order.updatedAt = new Date().toISOString();
    order.events.push({
      id: randomUUID(),
      fromStatus: order.status,
      toStatus: order.status,
      actorType: 'staff',
      notes: `Order assigned to staff member ${staffName}`,
      createdAt: order.updatedAt,
    });
    return order;
  }

  /**
   * Processes customer cancellation request from tracking page (FR-ORD-016).
   */
  async requestCustomerCancellation(
    storeId: string,
    orderId: string,
    phone: string,
    reason: string,
  ): Promise<{ cancelled: boolean; status: string; reason: string }> {
    const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
    const cleanPhone = normalizeEgyptianPhone(phone) ?? phone;
    if (order.customerPhone !== cleanPhone) {
      throw new BadRequestException('Phone number does not match order customer phone');
    }

    if (!['pending_confirmation', 'placed', 'confirmed', 'preparing'].includes(order.status)) {
      throw new BadRequestException(
        `Order is already in '${order.status}' status and cannot be cancelled automatically. Please contact merchant support.`,
      );
    }

    // Pre-shipment cancellation: cancel and release inventory
    const prevStatus = order.status;
    order.status = 'cancelled';
    order.customerCancellationRequested = true;
    order.customerCancellationReason = reason;
    order.updatedAt = new Date().toISOString();

    if (order.stockReserved) {
      this.inventory.restoreOrderStock(
        storeId,
        order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        'customer_cancellation_tracking_page',
        order.id,
        'customer',
      );
      order.stockReserved = false;
    }

    order.events.push({
      id: randomUUID(),
      fromStatus: prevStatus,
      toStatus: 'cancelled',
      actorType: 'customer',
      notes: `Customer cancelled order from tracking page: ${reason}`,
      createdAt: order.updatedAt,
    });

    await this.notifications.notifyMerchant({
      storeId,
      event: 'order_cancelled',
      titleAr: `إلغاء الطلب #${order.orderNumber} من صفحة التتبع`,
      titleEn: `Order #${order.orderNumber} cancelled from tracking page`,
      bodyAr: `قام العميل ${order.customerName} بإلغاء الطلب: ${reason}`,
      bodyEn: `Customer ${order.customerName} cancelled order: ${reason}`,
      payload: { orderId: order.id, orderNumber: order.orderNumber },
    });

    return { cancelled: true, status: order.status, reason };
  }
}
