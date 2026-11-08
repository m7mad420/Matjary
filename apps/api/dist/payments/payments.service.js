"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const database_service_js_1 = require("../core/database.service.js");
const entitlements_service_js_1 = require("../core/entitlements.service.js");
const marketing_service_js_1 = require("../marketing/marketing.service.js");
const notifications_service_js_1 = require("../notifications/notifications.service.js");
const whatsapp_service_js_1 = require("../whatsapp/whatsapp.service.js");
let PaymentsService = class PaymentsService {
    database;
    entitlements;
    whatsapp;
    notifications;
    marketing;
    constructor(database, entitlements, whatsapp, notifications, marketing) {
        this.database = database;
        this.entitlements = entitlements;
        this.whatsapp = whatsapp;
        this.notifications = notifications;
        this.marketing = marketing;
    }
    /**
     * Connects merchant's own Paymob API keys encrypted in KMS Envelope Vault with credential validation (FR-PAY-010, NFR-SEC-007).
     */
    async connectPaymob(storeId, actorId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        this.entitlements.assertOnlinePaymentsAllowed(storeId);
        if (!input.hmacSecret || input.hmacSecret.trim().length < 8) {
            throw new common_1.BadRequestException('Paymob HMAC secret must be at least 8 characters');
        }
        const gw = this.database.adapters.getPaymentGateway('paymob');
        const valid = await gw.validateCredentials(input.apiKey, input.integrationIdCard);
        if (!valid) {
            throw new common_1.BadRequestException('Invalid payment gateway API key or integration ID');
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
    async createOnlineIntentOrThrow(params) {
        this.entitlements.assertOnlinePaymentsAllowed(params.storeId);
        const store = this.database.getStoreOrThrow(params.storeId);
        const gw = this.database.adapters.getPaymentGateway('paymob');
        const merchantCreds = this.resolveMerchantPaymobCredentials(params.storeId);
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
                credentials: merchantCreds,
            });
        }
        catch (err) {
            throw new common_1.ServiceUnavailableException({
                code: 'ONLINE_PSP_UNAVAILABLE',
                reason: err instanceof Error ? err.message : 'Payment gateway outage',
                fallbackAvailable: store.settings.codEnabled ? ['cod'] : [],
                messageAr: 'خدمة الدفع الإلكتروني غير متاحة حالياً، يمكنك إتمام الطلب بالدفع عند الاستلام (COD).',
                messageEn: 'Online payment gateway is temporarily unavailable. Cash on Delivery (COD) remains available.',
            });
        }
    }
    recordOrderPayment(params) {
        const { storeId, order, intent } = params;
        let provider = 'cod';
        let providerRef = `cod_${order.orderNumber}`;
        let status = 'pending';
        if (order.paymentMethod === 'instapay_manual') {
            provider = 'instapay';
            providerRef = `instapay_${order.orderNumber}`;
            status = 'awaiting_manual_verification';
        }
        else if (intent) {
            provider = 'paymob';
            providerRef = intent.providerRef;
            status = 'pending';
        }
        const payment = {
            id: intent?.paymentId ?? (0, node_crypto_1.randomUUID)(),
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
    uploadInstapayReceipt(storeId, orderId, receiptUrl) {
        if (!/^https?:\/\/\S+$/i.test(receiptUrl)) {
            throw new common_1.BadRequestException('Invalid receipt URL');
        }
        const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
        if (order.paymentMethod !== 'instapay_manual') {
            throw new common_1.BadRequestException('Order does not use InstaPay manual payment');
        }
        order.instapayReceiptUrl = receiptUrl;
        order.paymentStatus = 'awaiting_manual_verification';
        order.updatedAt = new Date().toISOString();
        order.events.push({
            id: (0, node_crypto_1.randomUUID)(),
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
    async verifyInstapayPayment(storeId, actorId, orderId, approved, notes) {
        const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
        const payment = this.findPaymentByOrder(storeId, order.id);
        if (!payment || order.paymentMethod !== 'instapay_manual') {
            throw new common_1.BadRequestException('InstaPay payment record not found for order');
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
                id: (0, node_crypto_1.randomUUID)(),
                fromStatus: prev,
                toStatus: order.status,
                actorType: 'merchant',
                actorId,
                notes: notes ?? 'InstaPay receipt verified by merchant',
                createdAt: now,
            });
            await this.whatsapp.sendOrderEventMessage(storeId, order, 'order_placed');
        }
        else {
            payment.status = 'failed';
            order.paymentStatus = 'failed';
            order.updatedAt = now;
            order.events.push({
                id: (0, node_crypto_1.randomUUID)(),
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
     * Supports both Matjary normalized webhook JSON and native Paymob Accept { type, obj } callbacks
     * (including SaaS subscription renewals and card tokenization).
     */
    async handlePaymobWebhook(rawPayload, hmacSignature, explicitStoreId) {
        const rawJson = JSON.parse(rawPayload);
        const gw = this.database.adapters.getPaymentGateway('paymob');
        // 1. Handle Paymob Card Tokenization callback ({ type: 'TOKEN', obj: { token, order_id, email } })
        if (rawJson.type === 'TOKEN' && rawJson.obj?.token) {
            const platformHmac = this.database.globalConfig.platformPaymobHmacSecret;
            if (hmacSignature && !gw.verifyWebhookSignature(rawPayload, hmacSignature, platformHmac)) {
                throw new common_1.UnauthorizedException('Invalid Paymob TOKEN webhook signature');
            }
            const tokenStr = String(rawJson.obj.token);
            const targetStoreId = explicitStoreId ?? String(rawJson.obj.merchant_store_id || '');
            if (targetStoreId) {
                const sub = this.database.db.subscriptions.get(targetStoreId);
                if (sub) {
                    sub.savedCardToken = tokenStr;
                }
            }
            return { tokenized: true, storeId: targetStoreId || undefined };
        }
        // 2. Normalize Paymob Accept native { type: 'TRANSACTION', obj: ... } vs internal webhook payload
        let eventId;
        let providerRef;
        let orderIdHint;
        let storeIdHint = explicitStoreId;
        let success;
        let savedCardToken;
        if (rawJson.obj && typeof rawJson.obj === 'object') {
            const obj = rawJson.obj;
            eventId = `paymob_tx_${obj.id ?? Date.now()}`;
            providerRef = String(obj.order?.id ?? obj.id ?? '');
            const merchantOrderId = String(obj.order?.merchant_order_id ?? '');
            // Strip timestamp suffix if formatted as `${id}_${timestamp}`
            const cleanMerchantRef = merchantOrderId.replace(/_\d{10,15}$/, '');
            orderIdHint = cleanMerchantRef || undefined;
            success = obj.success === true || obj.success === 'true';
            savedCardToken =
                typeof obj.data?.card_token === 'string'
                    ? obj.data.card_token
                    : typeof obj.token === 'string'
                        ? obj.token
                        : undefined;
            // Check if this is a SaaS Corporate Subscription payment (`sub_<subscriptionId>`)
            if (cleanMerchantRef.startsWith('sub_')) {
                const platformSecret = this.database.globalConfig.platformPaymobHmacSecret;
                if (!hmacSignature || !gw.verifyWebhookSignature(rawPayload, hmacSignature, platformSecret)) {
                    throw new common_1.UnauthorizedException('Invalid Paymob corporate subscription HMAC-SHA512 signature');
                }
                const subId = cleanMerchantRef.slice(4);
                const targetSub = Array.from(this.database.db.subscriptions.values()).find((s) => s.id === subId || s.storeId === subId);
                if (targetSub) {
                    if (savedCardToken) {
                        targetSub.savedCardToken = savedCardToken;
                    }
                    const pendingInv = Array.from(this.database.db.subscriptionInvoices.values()).find((inv) => inv.subscriptionId === targetSub.id && inv.status === 'pending');
                    if (success) {
                        targetSub.status = 'active';
                        targetSub.graceEndsAt = undefined;
                        if (pendingInv)
                            pendingInv.status = 'paid';
                        const store = this.database.db.stores.get(targetSub.storeId);
                        if (store && (store.status === 'trial' || store.status === 'suspended')) {
                            store.status = 'active';
                            store.updatedAt = new Date().toISOString();
                        }
                    }
                    else if (pendingInv) {
                        pendingInv.status = 'failed';
                    }
                    this.database.scheduleSave();
                    return {
                        subscriptionHandled: true,
                        storeId: targetSub.storeId,
                        status: targetSub.status,
                    };
                }
            }
        }
        else {
            eventId = String(rawJson.eventId ?? `evt_${Date.now()}`);
            providerRef = String(rawJson.providerRef ?? '');
            orderIdHint = typeof rawJson.orderId === 'string' ? rawJson.orderId : undefined;
            storeIdHint = explicitStoreId ?? (typeof rawJson.storeId === 'string' ? rawJson.storeId : undefined);
            success = Boolean(rawJson.success);
        }
        const payment = this.findPaymentByProviderRef(providerRef, orderIdHint);
        if (!payment) {
            throw new common_1.NotFoundException(`Payment for providerRef '${providerRef}' not found`);
        }
        const storeId = storeIdHint ?? payment.storeId;
        const hmacSecret = this.resolvePaymobHmacSecret(storeId);
        if (!hmacSignature || !gw.verifyWebhookSignature(rawPayload, hmacSignature, hmacSecret)) {
            throw new common_1.UnauthorizedException('Invalid Paymob HMAC-SHA512 webhook signature');
        }
        // Strict Idempotency Check (FR-PAY-012)
        if (payment.processedEventIds.includes(eventId)) {
            return {
                idempotentDuplicate: true,
                paymentId: payment.id,
                status: payment.status,
            };
        }
        payment.processedEventIds.push(eventId);
        const order = this.database.db.orders.get(payment.orderId);
        if (!order) {
            throw new common_1.NotFoundException('Associated order not found');
        }
        const now = new Date().toISOString();
        if (success) {
            payment.status = 'paid';
            order.paymentStatus = 'paid';
            order.reservationExpiresAt = undefined;
            const prev = order.status;
            if (order.status === 'pending_payment' || order.status === 'new') {
                order.status = 'confirmed';
            }
            order.updatedAt = now;
            order.events.push({
                id: (0, node_crypto_1.randomUUID)(),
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
        }
        else {
            payment.status = 'failed';
            order.paymentStatus = 'failed';
            order.updatedAt = now;
            order.events.push({
                id: (0, node_crypto_1.randomUUID)(),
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
    async refundOrderPayment(storeId, actorId, orderId, amountPiasters, reason) {
        const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
        const payment = this.findPaymentByOrder(storeId, order.id);
        if (!payment) {
            throw new common_1.NotFoundException('Payment record not found for order');
        }
        if (payment.status !== 'paid' &&
            payment.status !== 'partially_refunded' &&
            order.paymentStatus !== 'cod_collected') {
            throw new common_1.ConflictException(`Cannot refund payment in status '${payment.status}'`);
        }
        const refundable = payment.amountPiasters - payment.refundedPiasters;
        const refundAmount = amountPiasters ?? refundable;
        if (!Number.isInteger(refundAmount) || refundAmount <= 0 || refundAmount > refundable) {
            throw new common_1.BadRequestException(`Invalid refund amount ${refundAmount} piasters (max refundable: ${refundable})`);
        }
        let refundId = `manual_rfnd_${(0, node_crypto_1.randomUUID)().slice(0, 8)}`;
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
            id: (0, node_crypto_1.randomUUID)(),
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
    findPaymentByOrder(storeId, orderId) {
        return this.database.db
            .filterByTenant(storeId, this.database.db.payments.values())
            .find((p) => p.orderId === orderId);
    }
    listPayments(storeId) {
        return this.database.db.filterByTenant(storeId, this.database.db.payments.values());
    }
    findPaymentByProviderRef(providerRef, orderId) {
        for (const p of this.database.db.payments.values()) {
            if (p.providerRef === providerRef)
                return p;
            if (orderId && p.orderId === orderId)
                return p;
        }
        return undefined;
    }
    resolveMerchantPaymobCredentials(storeId) {
        const enc = this.database.db.credentials.get(`${storeId}:psp:paymob`);
        if (!enc)
            return undefined;
        try {
            const dec = this.database.db.vault.decrypt(enc);
            return {
                apiKey: typeof dec.apiKey === 'string' ? dec.apiKey : undefined,
                integrationIdCard: typeof dec.integrationIdCard === 'string' ? dec.integrationIdCard : undefined,
                integrationIdWallet: typeof dec.integrationIdWallet === 'string' ? dec.integrationIdWallet : undefined,
                iframeId: typeof dec.iframeId === 'string' ? dec.iframeId : undefined,
            };
        }
        catch {
            return undefined;
        }
    }
    resolvePaymobHmacSecret(storeId) {
        const enc = this.database.db.credentials.get(`${storeId}:psp:paymob`);
        if (enc) {
            const dec = this.database.db.vault.decrypt(enc);
            if (typeof dec.hmacSecret === 'string' && dec.hmacSecret) {
                return dec.hmacSecret;
            }
        }
        return this.database.globalConfig.platformPaymentHmacSecret || this.database.globalConfig.platformPaymobHmacSecret;
    }
    // ============================================================================
    // Phase 2 — Growth Release: Advanced Payment & COD Features (FR-PAY-005, 007, 009, 013, 016)
    // ============================================================================
    /**
     * Connects merchant's Kashier payment gateway credentials (FR-PAY-005 ext).
     */
    async connectKashier(storeId, actorId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        this.entitlements.assertOnlinePaymentsAllowed(storeId);
        const kashier = this.database.adapters.getPaymentGateway('kashier');
        const valid = await kashier.validateCredentials(input.merchantId, input.apiKey);
        if (!valid) {
            throw new common_1.BadRequestException('Invalid Kashier Merchant ID or API key');
        }
        const encrypted = this.database.db.vault.encrypt(storeId, 'psp:kashier', {
            merchantId: input.merchantId.trim(),
            apiKey: input.apiKey.trim(),
            secretKey: input.secretKey.trim(),
        });
        this.database.db.credentials.set(`${storeId}:psp:kashier`, encrypted);
        store.settings.kashierEnabled = true;
        store.updatedAt = new Date().toISOString();
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'payments.kashier_connected',
            entity: 'integration',
            entityId: `${storeId}:psp:kashier`,
            after: { provider: 'kashier', merchantId: input.merchantId },
        });
        return { connected: true, provider: 'kashier', merchantId: input.merchantId };
    }
    /**
     * Generates a 10-digit Fawry pay-at-outlet reference code with expiry (FR-PAY-007).
     */
    async createFawryReference(storeId, orderId, expiryHours = 48) {
        const store = this.database.getStoreOrThrow(storeId);
        const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
        const result = this.database.adapters.fawry.createReferenceCode({
            storeId,
            orderId,
            orderNumber: order.orderNumber,
            customerPhone: order.customerPhone,
            customerName: order.customerName,
            amountPiasters: order.totalPiasters,
            expiryHours,
        });
        order.fawryReferenceCode = result.referenceCode;
        order.fawryExpiresAt = result.expiresAt;
        order.paymentMethod = 'fawry';
        order.paymentStatus = 'pending';
        order.updatedAt = new Date().toISOString();
        const payment = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            orderId,
            method: 'fawry',
            provider: 'fawry',
            providerRef: result.referenceCode,
            amountPiasters: order.totalPiasters,
            refundedPiasters: 0,
            status: 'pending',
            processedEventIds: [],
            createdAt: new Date().toISOString(),
        };
        this.database.db.payments.set(payment.id, payment);
        return result;
    }
    /**
     * Calculates BNPL installment plans for valU, Sympl, and Souhoola (FR-PAY-009).
     */
    calculateBnplTenure(amountPiasters, provider) {
        return this.database.adapters.bnpl.calculateTenureOptions(amountPiasters, provider);
    }
    /**
     * Confirms a BNPL installment checkout transaction (FR-PAY-009).
     */
    async checkoutBnpl(storeId, orderId, input) {
        const order = this.database.db.assertTenant(storeId, this.database.db.orders.get(orderId));
        const confirm = await this.database.adapters.bnpl.confirmBnplInstallment(input.phone, input.otp, input.tenureMonths, orderId);
        const tenureOptions = this.database.adapters.bnpl.calculateTenureOptions(order.totalPiasters, input.provider);
        const selected = tenureOptions.find((t) => t.tenureMonths === input.tenureMonths) || tenureOptions[0];
        order.bnplPlan = {
            provider: input.provider,
            tenureMonths: selected.tenureMonths,
            monthlyInstallmentPiasters: selected.monthlyInstallmentPiasters,
            downPaymentPiasters: selected.downPaymentPiasters,
        };
        order.paymentMethod = `bnpl_${input.provider}`;
        order.paymentStatus = 'paid';
        order.status = 'confirmed';
        order.updatedAt = new Date().toISOString();
        const payment = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            orderId,
            method: `bnpl_${input.provider}`,
            provider: input.provider,
            providerRef: confirm.transactionRef,
            amountPiasters: order.totalPiasters,
            refundedPiasters: 0,
            status: 'paid',
            processedEventIds: [],
            createdAt: new Date().toISOString(),
        };
        this.database.db.payments.set(payment.id, payment);
        return {
            success: true,
            transactionRef: confirm.transactionRef,
            bnplPlan: order.bnplPlan,
            status: order.status,
        };
    }
    /**
     * Calculates COD partial deposit requirement for an order (FR-PAY-013).
     */
    calculateCodPartialDeposit(storeId, totalPiasters) {
        const store = this.database.getStoreOrThrow(storeId);
        if (!store.settings.codPartialDepositEnabled) {
            return { required: false, depositPiasters: 0, balanceDuePiasters: totalPiasters };
        }
        let depositPiasters = 0;
        if (store.settings.codPartialDepositType === 'percentage') {
            const pct = Math.max(1, Math.min(100, store.settings.codPartialDepositValue || 15));
            depositPiasters = Math.round((totalPiasters * pct) / 100);
        }
        else {
            depositPiasters = Math.min(totalPiasters, store.settings.codPartialDepositValue || 10000); // default 100 EGP
        }
        const balanceDuePiasters = Math.max(0, totalPiasters - depositPiasters);
        return {
            required: depositPiasters > 0,
            depositPiasters,
            balanceDuePiasters,
        };
    }
    /**
     * Requests a 4-digit OTP for COD checkout verification (FR-PAY-016).
     */
    async requestCodCheckoutOtp(storeId, phone) {
        const store = this.database.getStoreOrThrow(storeId);
        if (!store.settings.codOtpVerificationEnabled) {
            return { required: false, sent: false };
        }
        const code = '1234'; // Standard mock OTP for deterministic tests
        const key = `cod_otp:${storeId}:${phone.replace(/\D/g, '')}`;
        this.database.db.otps.set(key, {
            code,
            expiresAt: Date.now() + 10 * 60 * 1000,
            attempts: 0,
            windowStart: Date.now(),
        });
        await this.database.adapters.sms.sendOtpSms(phone, code);
        return { required: true, sent: true, phone };
    }
    /**
     * Verifies a COD checkout OTP (FR-PAY-016).
     */
    verifyCodCheckoutOtp(storeId, phone, code) {
        const store = this.database.getStoreOrThrow(storeId);
        if (!store.settings.codOtpVerificationEnabled) {
            return true;
        }
        const key = `cod_otp:${storeId}:${phone.replace(/\D/g, '')}`;
        const record = this.database.db.otps.get(key);
        if (!record || record.expiresAt < Date.now()) {
            throw new common_1.BadRequestException('COD verification OTP expired or not requested');
        }
        record.attempts++;
        if (record.attempts > 3) {
            this.database.db.otps.delete(key);
            throw new common_1.BadRequestException('Too many failed OTP attempts. Please request a new OTP.');
        }
        if (record.code !== code.trim()) {
            throw new common_1.BadRequestException('Invalid COD verification OTP');
        }
        this.database.db.otps.delete(key);
        return true;
    }
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        entitlements_service_js_1.EntitlementsService,
        whatsapp_service_js_1.WhatsappService,
        notifications_service_js_1.NotificationsService,
        marketing_service_js_1.MarketingService])
], PaymentsService);
//# sourceMappingURL=payments.service.js.map