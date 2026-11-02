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
exports.BillingService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const i18n_1 = require("@matjary/i18n");
const money_1 = require("@matjary/money");
const database_service_js_1 = require("../core/database.service.js");
const entitlements_service_js_1 = require("../core/entitlements.service.js");
const notifications_service_js_1 = require("../notifications/notifications.service.js");
const SUBSCRIPTION_VAT_PERCENT = 14;
let BillingService = class BillingService {
    database;
    entitlements;
    notifications;
    sentRenewalReminders = new Set();
    constructor(database, entitlements, notifications) {
        this.database = database;
        this.entitlements = entitlements;
        this.notifications = notifications;
    }
    listPlans() {
        return this.entitlements.listPlans();
    }
    getSubscriptionOverview(storeId) {
        this.database.getStoreOrThrow(storeId);
        const sub = this.entitlements.getSubscription(storeId);
        const plan = this.entitlements.getPlan(sub.planCode);
        const productsCount = this.database.db
            .filterByTenant(storeId, this.database.db.products.values())
            .filter((p) => p.status !== 'archived').length;
        const staffCount = this.database.db
            .filterByTenant(storeId, this.database.db.members.values())
            .filter((m) => m.role !== 'owner' && m.status !== 'deactivated').length;
        const waConn = this.database.db.waConnections.get(storeId);
        const invoices = this.listStoreInvoices(storeId);
        return {
            subscription: sub,
            plan,
            usage: {
                productsUsed: productsCount,
                maxProducts: plan.limits.maxProducts,
                staffUsed: staffCount,
                maxStaff: plan.limits.maxStaff,
                whatsappMessagesUsed: waConn?.messagesUsedMonth ?? 0,
                whatsappIncludedQuota: plan.limits.whatsappIncludedQuota,
            },
            invoices,
        };
    }
    listStoreInvoices(storeId) {
        return this.database.db
            .filterByTenant(storeId, this.database.db.subscriptionInvoices.values())
            .sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt));
    }
    /**
     * Immediate prorated upgrades & end-of-cycle downgrades via Paymob (saved card token, wallet, Fawry)
     * generating 14% VAT-compliant Egyptian subscription invoices (FR-SUB-003, 004, 007, 009).
     */
    async changePlan(storeId, actorId, input) {
        const store = this.database.getStoreOrThrow(storeId);
        const sub = this.entitlements.getSubscription(storeId);
        const currentPlan = this.entitlements.getPlan(sub.planCode);
        const targetPlan = this.entitlements.getPlan(input.targetPlanCode);
        const cycle = input.billingCycle ?? sub.billingCycle ?? 'monthly';
        const nowMs = input.nowMs ?? Date.now();
        const currentCyclePrice = this.getCyclePricePiasters(currentPlan, sub.billingCycle);
        const targetCyclePrice = this.getCyclePricePiasters(targetPlan, cycle);
        // Case 1: End-of-cycle Downgrade (FR-SUB-007)
        if (sub.planCode !== 'free_trial' &&
            sub.status === 'active' &&
            targetCyclePrice < currentCyclePrice) {
            sub.scheduledPlanCode = input.targetPlanCode;
            this.database.recordAudit({
                storeId,
                actorType: 'merchant',
                actorId,
                action: 'billing.downgrade_scheduled',
                entity: 'subscription',
                entityId: sub.id,
                after: { scheduledPlanCode: input.targetPlanCode, effectiveAt: sub.currentPeriodEnd },
            });
            return {
                changeType: 'downgrade_scheduled',
                effectiveAt: sub.currentPeriodEnd,
                subscription: sub,
            };
        }
        // Case 2: Immediate Upgrade (Prorated if mid-cycle on an active paid plan; full cycle if from free_trial/suspended/expired)
        const cycleDays = cycle === 'annual' ? 365 : cycle === 'quarterly' ? 90 : 30;
        let rawNetChargePiasters = targetCyclePrice;
        if (sub.planCode !== 'free_trial' && sub.status === 'active') {
            const periodEndMs = Date.parse(sub.currentPeriodEnd);
            const periodStartMs = Date.parse(sub.currentPeriodStart);
            const totalDays = Math.max(1, Math.round((periodEndMs - periodStartMs) / 86400_000));
            const daysRemaining = Math.max(0, Math.ceil((periodEndMs - nowMs) / 86400_000));
            if (daysRemaining > 0 && daysRemaining < totalDays) {
                rawNetChargePiasters = (0, money_1.calculateProratedUpgradePiasters)(currentCyclePrice, targetCyclePrice, daysRemaining, totalDays);
            }
        }
        // Apply available account credits first
        const appliedCredits = Math.min(sub.creditsPiasters, rawNetChargePiasters);
        sub.creditsPiasters -= appliedCredits;
        const netAfterCredits = Math.max(0, rawNetChargePiasters - appliedCredits);
        // 14% Egyptian VAT calculation (FR-SUB-009)
        const vatCalc = (0, money_1.calculateVatPiasters)(netAfterCredits, SUBSCRIPTION_VAT_PERCENT, false);
        const netPiasters = vatCalc.netAmountPiasters;
        const vatPiasters = vatCalc.vatPiasters;
        const totalPiasters = vatCalc.grossAmountPiasters;
        const gw = this.database.adapters.getPaymentGateway('paymob');
        let invoiceStatus = 'paid';
        let fawryRefCode;
        let checkoutUrl;
        if (totalPiasters > 0) {
            if (input.savedCardToken) {
                const charge = await gw.chargeSavedCardToken(input.savedCardToken, totalPiasters, `sub_${storeId}`);
                if (charge.status !== 'paid') {
                    this.enterGracePeriodOnFailedPayment(storeId, nowMs);
                    throw new common_1.BadRequestException({
                        code: 'SUBSCRIPTION_PAYMENT_FAILED',
                        message: 'Saved card recurring charge failed; 7-day grace period started (FR-SUB-006)',
                    });
                }
                sub.savedCardToken = input.savedCardToken;
                invoiceStatus = 'paid';
            }
            else {
                const intent = await gw.createPaymentIntent({
                    storeId,
                    orderId: `sub_${sub.id}`,
                    amountPiasters: totalPiasters,
                    currency: 'EGP',
                    method: input.paymentMethod,
                    customerName: store.name,
                    customerPhone: store.whatsappNumber,
                    customerEmail: store.contactEmail,
                    redirectUrl: `https://app.matjary.com/billing/callback?storeId=${storeId}`,
                });
                fawryRefCode = intent.referenceCode;
                checkoutUrl = intent.checkoutUrl ?? intent.iframeUrl;
                // For Fawry reference codes, payment remains pending until paid at outlet unless settled; for direct upgrade flows card/wallet settle upon completion
                invoiceStatus = input.paymentMethod === 'fawry' ? 'pending' : 'paid';
            }
        }
        const nowIso = new Date(nowMs).toISOString();
        const invoice = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            subscriptionId: sub.id,
            invoiceNumber: `INV-SUB-${nowMs.toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
            planCode: input.targetPlanCode,
            netPiasters,
            vatPiasters,
            totalPiasters,
            paymentMethod: input.paymentMethod,
            fawryRefCode,
            status: invoiceStatus,
            issuedAt: nowIso,
        };
        this.database.db.subscriptionInvoices.set(invoice.id, invoice);
        if (invoiceStatus === 'paid') {
            const wasFromTrialOrExpired = sub.planCode === 'free_trial' || Date.parse(sub.currentPeriodEnd) <= nowMs;
            sub.planCode = input.targetPlanCode;
            sub.billingCycle = cycle;
            sub.status = 'active';
            sub.graceEndsAt = undefined;
            sub.scheduledPlanCode = undefined;
            if (wasFromTrialOrExpired) {
                sub.currentPeriodStart = nowIso;
                sub.currentPeriodEnd = new Date(nowMs + cycleDays * 86400_000).toISOString();
            }
            if (store.status === 'trial' || store.status === 'suspended') {
                store.status = 'active';
                store.updatedAt = nowIso;
            }
        }
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'billing.plan_upgraded',
            entity: 'subscription',
            entityId: sub.id,
            after: {
                planCode: sub.planCode,
                invoiceNumber: invoice.invoiceNumber,
                netPiasters,
                vatPiasters,
                totalPiasters,
            },
        });
        return {
            changeType: 'upgraded_immediately',
            proratedNetPiasters: rawNetChargePiasters,
            creditsAppliedPiasters: appliedCredits,
            subscription: sub,
            invoice,
            checkoutUrl,
            fawryRefCode,
        };
    }
    /**
     * Enters 7-day grace period after a failed/missed subscription renewal payment (FR-SUB-006).
     */
    enterGracePeriodOnFailedPayment(storeId, nowMs = Date.now()) {
        const sub = this.entitlements.getSubscription(storeId);
        const graceDays = this.database.globalConfig.gracePeriodDays;
        sub.status = 'past_due';
        sub.graceEndsAt = new Date(nowMs + graceDays * 86400_000).toISOString();
        return sub;
    }
    /**
     * Processes 7/3/1-day renewal reminders (FR-SUB-005), recurring card renewals (FR-SUB-004),
     * end-of-cycle downgrades (FR-SUB-007), and 7-day grace storefront suspension (FR-SUB-006).
     */
    async processSubscriptionLifecycleSweep(nowMs = Date.now()) {
        let remindersSent = 0;
        let enteredGrace = 0;
        let suspendedStores = 0;
        let renewedCount = 0;
        for (const sub of this.database.db.subscriptions.values()) {
            const store = this.database.db.stores.get(sub.storeId);
            if (!store || store.status === 'closed')
                continue;
            const expiryIso = sub.status === 'trialing' ? sub.trialEndsAt ?? sub.currentPeriodEnd : sub.currentPeriodEnd;
            const daysUntilExpiry = Math.ceil((Date.parse(expiryIso) - nowMs) / 86400_000);
            // 1. 7, 3, and 1 day renewal reminders via email, WhatsApp, and in-app (FR-SUB-005)
            if ((daysUntilExpiry === 7 || daysUntilExpiry === 3 || daysUntilExpiry === 1) && sub.status !== 'suspended') {
                const reminderKey = `${sub.storeId}:${expiryIso}:${daysUntilExpiry}`;
                if (!this.sentRenewalReminders.has(reminderKey)) {
                    this.sentRenewalReminders.add(reminderKey);
                    await this.notifications.notifyMerchant({
                        storeId: sub.storeId,
                        event: 'subscription_renewal',
                        titleAr: `تذكير بتجديد اشتراك متجري خلال ${daysUntilExpiry} أيام`,
                        titleEn: `Matjary Subscription Renewal in ${daysUntilExpiry} day(s)`,
                        bodyAr: `ينتهي اشتراك متجرك (${store.name}) خلال ${daysUntilExpiry} يوم. يرجى التجديد لتجنب توقف المتجر.`,
                        bodyEn: `Your subscription for ${store.name} expires in ${daysUntilExpiry} day(s).`,
                    });
                    remindersSent += 1;
                }
            }
            // 2. Period expired -> apply scheduled downgrade or attempt auto-renewal / enter 7-day grace
            if ((sub.status === 'active' || sub.status === 'trialing') && Date.parse(expiryIso) <= nowMs) {
                if (sub.scheduledPlanCode) {
                    sub.planCode = sub.scheduledPlanCode;
                    sub.scheduledPlanCode = undefined;
                }
                if (sub.savedCardToken && sub.planCode !== 'free_trial') {
                    const plan = this.entitlements.getPlan(sub.planCode);
                    const net = this.getCyclePricePiasters(plan, sub.billingCycle);
                    const vat = (0, money_1.calculateVatPiasters)(net, SUBSCRIPTION_VAT_PERCENT, false);
                    const gw = this.database.adapters.getPaymentGateway('paymob');
                    const charge = await gw.chargeSavedCardToken(sub.savedCardToken, vat.grossAmountPiasters, `renew_${sub.storeId}`);
                    if (charge.status === 'paid') {
                        const cycleDays = sub.billingCycle === 'annual' ? 365 : sub.billingCycle === 'quarterly' ? 90 : 30;
                        sub.status = 'active';
                        sub.currentPeriodStart = new Date(nowMs).toISOString();
                        sub.currentPeriodEnd = new Date(nowMs + cycleDays * 86400_000).toISOString();
                        sub.graceEndsAt = undefined;
                        const inv = {
                            id: (0, node_crypto_1.randomUUID)(),
                            storeId: sub.storeId,
                            subscriptionId: sub.id,
                            invoiceNumber: `INV-REN-${nowMs.toString().slice(-6)}`,
                            planCode: sub.planCode,
                            netPiasters: vat.netAmountPiasters,
                            vatPiasters: vat.vatPiasters,
                            totalPiasters: vat.grossAmountPiasters,
                            paymentMethod: 'card',
                            status: 'paid',
                            issuedAt: sub.currentPeriodStart,
                        };
                        this.database.db.subscriptionInvoices.set(inv.id, inv);
                        renewedCount += 1;
                        continue;
                    }
                }
                this.enterGracePeriodOnFailedPayment(sub.storeId, nowMs);
                enteredGrace += 1;
            }
            // 3. Past-due grace period elapsed -> suspend storefront while retaining data (FR-SUB-006)
            if (sub.status === 'past_due' && sub.graceEndsAt && Date.parse(sub.graceEndsAt) <= nowMs) {
                sub.status = 'suspended';
                store.status = 'suspended';
                store.updatedAt = new Date(nowMs).toISOString();
                suspendedStores += 1;
            }
        }
        return { remindersSent, renewedCount, enteredGrace, suspendedStores };
    }
    /**
     * Generates tax-compliant 14% VAT Egyptian subscription invoice document (FR-SUB-009, NFR-LEG-005).
     */
    getSubscriptionTaxInvoiceDocument(storeId, invoiceId) {
        const store = this.database.getStoreOrThrow(storeId);
        const invoice = this.database.db.assertTenant(storeId, this.database.db.subscriptionInvoices.get(invoiceId));
        const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8" /><title>فاتورة ضريبية - ${invoice.invoiceNumber}</title></head>
<body>
  <h1>متجري (Matjary SaaS) - فاتورة اشتراك ضريبية</h1>
  <p>رقم الفاتورة: ${invoice.invoiceNumber}</p>
  <p>تاريخ الإصدار: ${(0, i18n_1.formatCairoDateTime)(invoice.issuedAt, 'ar')}</p>
  <p>المتجر: ${store.name} (${store.subdomain}.matjary.com)</p>
  ${store.taxSettings.taxRegistrationNumber ? `<p>الرقم الضريبي للعميل: ${store.taxSettings.taxRegistrationNumber}</p>` : ''}
  <hr />
  <p>الباقة: ${invoice.planCode}</p>
  <p>المبلغ الصافي قبل الضريبة: ${(0, money_1.formatEgp)(invoice.netPiasters, 'ar')}</p>
  <p>ضريبة القيمة المضافة (${SUBSCRIPTION_VAT_PERCENT}%): ${(0, money_1.formatEgp)(invoice.vatPiasters, 'ar')}</p>
  <h3>الإجمالي شامل الضريبة: ${(0, money_1.formatEgp)(invoice.totalPiasters, 'ar')}</h3>
  <p>الحالة: ${invoice.status}</p>
</body>
</html>`;
        return {
            invoice,
            vatRatePercent: SUBSCRIPTION_VAT_PERCENT,
            sellerName: 'Matjary Egypt LLC (متجري)',
            buyerStoreName: store.name,
            buyerTaxRegistrationNumber: store.taxSettings.taxRegistrationNumber,
            downloadablePdfHtml: html,
        };
    }
    getCyclePricePiasters(plan, cycle) {
        if (cycle === 'annual')
            return plan.annualPricePiasters;
        if (cycle === 'quarterly')
            return plan.monthlyPricePiasters * 3;
        return plan.monthlyPricePiasters;
    }
};
exports.BillingService = BillingService;
exports.BillingService = BillingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        entitlements_service_js_1.EntitlementsService,
        notifications_service_js_1.NotificationsService])
], BillingService);
//# sourceMappingURL=billing.service.js.map