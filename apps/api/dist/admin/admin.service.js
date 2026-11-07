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
exports.AdminService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const eg_geo_1 = require("@matjary/eg-geo");
const themes_1 = require("@matjary/themes");
const database_service_js_1 = require("../core/database.service.js");
const entitlements_service_js_1 = require("../core/entitlements.service.js");
let AdminService = class AdminService {
    database;
    entitlements;
    constructor(database, entitlements) {
        this.database = database;
        this.entitlements = entitlements;
    }
    /**
     * Lists all tenants with search and multi-criteria filters (FR-ADM-001).
     */
    listTenants(filters) {
        const results = [];
        for (const store of this.database.db.stores.values()) {
            const sub = this.database.db.subscriptions.get(store.id);
            const storeOrders = Array.from(this.database.db.orders.values()).filter((o) => o.storeId === store.id && o.status !== 'cancelled');
            const gmvPiasters = storeOrders.reduce((acc, o) => acc + o.totalPiasters, 0);
            if (filters?.status && store.status !== filters.status)
                continue;
            if (filters?.category && store.category !== filters.category)
                continue;
            if (filters?.planCode && sub?.planCode !== filters.planCode)
                continue;
            if (filters?.minGmvPiasters !== undefined && gmvPiasters < filters.minGmvPiasters)
                continue;
            if (filters?.search) {
                const q = filters.search.trim().toLowerCase();
                if (!store.name.toLowerCase().includes(q) &&
                    !store.subdomain.toLowerCase().includes(q) &&
                    store.id !== q) {
                    continue;
                }
            }
            results.push({
                store,
                subscription: sub,
                ordersCount: storeOrders.length,
                gmvPiasters,
            });
        }
        return results;
    }
    /**
     * Audited administrative tenant actions — every action requires a mandatory reason (FR-ADM-002).
     */
    suspendStore(adminId, storeId, reason) {
        this.assertMandatoryReason(reason);
        const store = this.database.getStoreOrThrow(storeId);
        const before = { status: store.status };
        store.status = 'suspended';
        store.updatedAt = new Date().toISOString();
        const sub = this.database.db.subscriptions.get(storeId);
        if (sub)
            sub.status = 'suspended';
        this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        const audit = this.database.recordAudit({
            storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.store_suspended',
            entity: 'store',
            entityId: storeId,
            reason: reason.trim(),
            before,
            after: { status: 'suspended' },
        });
        return { store, audit };
    }
    reactivateStore(adminId, storeId, reason) {
        this.assertMandatoryReason(reason);
        const store = this.database.getStoreOrThrow(storeId);
        const before = { status: store.status };
        store.status = 'active';
        store.updatedAt = new Date().toISOString();
        const sub = this.database.db.subscriptions.get(storeId);
        if (sub) {
            sub.status = sub.planCode === 'free_trial' ? 'trialing' : 'active';
            sub.graceEndsAt = undefined;
        }
        const audit = this.database.recordAudit({
            storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.store_reactivated',
            entity: 'store',
            entityId: storeId,
            reason: reason.trim(),
            before,
            after: { status: 'active' },
        });
        return { store, audit };
    }
    extendTrial(adminId, storeId, extraDays, reason) {
        this.assertMandatoryReason(reason);
        if (!Number.isInteger(extraDays) || extraDays <= 0 || extraDays > 90) {
            throw new common_1.BadRequestException('extraDays must be an integer between 1 and 90');
        }
        this.database.getStoreOrThrow(storeId);
        const sub = this.entitlements.getSubscription(storeId);
        const baseMs = sub.trialEndsAt ? Date.parse(sub.trialEndsAt) : Date.now();
        const before = { trialEndsAt: sub.trialEndsAt };
        const newTrialEnd = new Date(Math.max(Date.now(), baseMs) + extraDays * 86400_000).toISOString();
        sub.trialEndsAt = newTrialEnd;
        if (sub.planCode === 'free_trial') {
            sub.currentPeriodEnd = newTrialEnd;
            sub.status = 'trialing';
        }
        const audit = this.database.recordAudit({
            storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.trial_extended',
            entity: 'subscription',
            entityId: sub.id,
            reason: reason.trim(),
            before,
            after: { trialEndsAt: newTrialEnd, extraDays },
        });
        return { subscription: sub, audit };
    }
    changeStorePlan(adminId, storeId, planCode, reason) {
        this.assertMandatoryReason(reason);
        const store = this.database.getStoreOrThrow(storeId);
        const plan = this.entitlements.getPlan(planCode);
        const sub = this.entitlements.getSubscription(storeId);
        const before = { planCode: sub.planCode, status: sub.status };
        sub.planCode = plan.code;
        sub.status = plan.code === 'free_trial' ? 'trialing' : 'active';
        sub.graceEndsAt = undefined;
        if (store.status === 'suspended' || store.status === 'trial') {
            store.status = plan.code === 'free_trial' ? 'trial' : 'active';
        }
        const audit = this.database.recordAudit({
            storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.plan_changed',
            entity: 'subscription',
            entityId: sub.id,
            reason: reason.trim(),
            before,
            after: { planCode: sub.planCode, status: sub.status },
        });
        return { subscription: sub, audit };
    }
    applyStoreCredits(adminId, storeId, creditsPiasters, reason) {
        this.assertMandatoryReason(reason);
        if (!Number.isInteger(creditsPiasters) || creditsPiasters <= 0) {
            throw new common_1.BadRequestException('creditsPiasters must be a positive integer');
        }
        this.database.getStoreOrThrow(storeId);
        const sub = this.entitlements.getSubscription(storeId);
        const before = { creditsPiasters: sub.creditsPiasters };
        sub.creditsPiasters += creditsPiasters;
        const audit = this.database.recordAudit({
            storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.credits_applied',
            entity: 'subscription',
            entityId: sub.id,
            reason: reason.trim(),
            before,
            after: { creditsPiasters: sub.creditsPiasters },
        });
        return { subscription: sub, audit };
    }
    /**
     * Dynamic plan configuration without code redeployment (FR-ADM-003).
     */
    upsertPlanConfig(adminId, plan, reason) {
        this.assertMandatoryReason(reason);
        const updated = this.entitlements.upsertPlan(plan);
        this.database.recordAudit({
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.plan_config_updated',
            entity: 'plan',
            entityId: plan.code,
            reason: reason.trim(),
            after: updated,
        });
        return updated;
    }
    /**
     * Platform-wide SaaS & Commerce KPIs: active stores, trials, MRR, churn, GMV, orders, WhatsApp usage (FR-ADM-004).
     */
    getPlatformMetrics() {
        let activeStores = 0;
        let trialStores = 0;
        let suspendedStores = 0;
        let closedStores = 0;
        let mrrPiasters = 0;
        for (const store of this.database.db.stores.values()) {
            if (store.status === 'active')
                activeStores += 1;
            else if (store.status === 'trial')
                trialStores += 1;
            else if (store.status === 'suspended')
                suspendedStores += 1;
            else if (store.status === 'closed')
                closedStores += 1;
            const sub = this.database.db.subscriptions.get(store.id);
            if (sub && sub.status === 'active' && sub.planCode !== 'free_trial') {
                const plan = this.entitlements.getPlan(sub.planCode);
                if (sub.billingCycle === 'annual') {
                    mrrPiasters += Math.round(plan.annualPricePiasters / 12);
                }
                else {
                    mrrPiasters += plan.monthlyPricePiasters;
                }
            }
        }
        const totalStores = this.database.db.stores.size;
        const churned = suspendedStores + closedStores;
        const churnRatePercent = totalStores > 0 ? Number(((churned / totalStores) * 100).toFixed(2)) : 0;
        let totalOrders = 0;
        let totalGmvPiasters = 0;
        for (const order of this.database.db.orders.values()) {
            if (order.status !== 'cancelled') {
                totalOrders += 1;
                totalGmvPiasters += order.totalPiasters;
            }
        }
        let whatsappMessagesMonth = 0;
        let whatsappExtraCostPiastersMonth = 0;
        for (const conn of this.database.db.waConnections.values()) {
            whatsappMessagesMonth += conn.messagesUsedMonth;
            whatsappExtraCostPiastersMonth += conn.extraCostPiastersMonth;
        }
        return {
            totalStores,
            activeStores,
            trialStores,
            suspendedStores,
            closedStores,
            mrrPiasters,
            churnRatePercent,
            totalOrders,
            totalGmvPiasters,
            whatsappMessagesMonth,
            whatsappExtraCostPiastersMonth,
        };
    }
    /**
     * Content moderation flagging & Acceptable-Use Policy takedown (FR-ADM-006, NFR-LEG-003).
     */
    createModerationFlag(input) {
        this.database.getStoreOrThrow(input.storeId);
        this.assertMandatoryReason(input.reason);
        if (input.productId) {
            this.database.db.assertTenant(input.storeId, this.database.db.products.get(input.productId));
        }
        const flag = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId: input.storeId,
            productId: input.productId,
            reason: input.reason.trim(),
            status: 'open',
            createdAt: new Date().toISOString(),
        };
        this.database.db.moderationFlags.set(flag.id, flag);
        return flag;
    }
    listModerationFlags(status) {
        const flags = Array.from(this.database.db.moderationFlags.values());
        return status ? flags.filter((f) => f.status === status) : flags;
    }
    resolveModerationFlag(adminId, flagId, input) {
        this.assertMandatoryReason(input.reason);
        const flag = this.database.db.moderationFlags.get(flagId);
        if (!flag) {
            throw new common_1.NotFoundException(`Moderation flag ${flagId} not found`);
        }
        const store = this.database.getStoreOrThrow(flag.storeId);
        flag.resolvedBy = adminId;
        flag.resolutionNotes = input.reason.trim();
        if (input.action === 'approve') {
            flag.status = 'approved';
        }
        else {
            flag.status = 'taken_down';
            if (flag.productId) {
                const product = this.database.db.products.get(flag.productId);
                if (product && product.storeId === flag.storeId) {
                    product.status = 'archived';
                    product.updatedAt = new Date().toISOString();
                }
            }
            else {
                store.status = 'suspended';
                store.updatedAt = new Date().toISOString();
            }
            this.database.adapters.cloudflare.purgeStoreCacheTags(store.subdomain);
        }
        const audit = this.database.recordAudit({
            storeId: flag.storeId,
            actorType: 'admin',
            actorId: adminId,
            action: `admin.moderation.${input.action}`,
            entity: flag.productId ? 'product' : 'store',
            entityId: flag.productId ?? flag.storeId,
            reason: input.reason.trim(),
            after: { flagId: flag.id, status: flag.status },
        });
        return { flag, audit };
    }
    /**
     * Global platform configuration (themes, governorates, trial/grace days, admin IP allowlist) (FR-ADM-007).
     */
    getGlobalConfig() {
        return {
            config: structuredClone(this.database.globalConfig),
            themesCount: themes_1.CORE_THEMES.length,
            governoratesCount: eg_geo_1.EGYPTIAN_GOVERNORATES.length,
        };
    }
    updateGlobalConfig(adminId, patch, reason) {
        this.assertMandatoryReason(reason);
        const before = structuredClone(this.database.globalConfig);
        this.database.globalConfig = { ...this.database.globalConfig, ...patch };
        this.database.recordAudit({
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.global_config_updated',
            entity: 'global_config',
            reason: reason.trim(),
            before,
            after: this.database.globalConfig,
        });
        return this.getGlobalConfig();
    }
    /**
     * Subscription payments, failed invoices & refunds management (FR-ADM-011).
     */
    listSubscriptionInvoices(status) {
        const all = Array.from(this.database.db.subscriptionInvoices.values());
        return status ? all.filter((i) => i.status === status) : all;
    }
    refundSubscriptionInvoice(adminId, invoiceId, reason) {
        this.assertMandatoryReason(reason);
        const invoice = this.database.db.subscriptionInvoices.get(invoiceId);
        if (!invoice) {
            throw new common_1.NotFoundException(`Subscription invoice ${invoiceId} not found`);
        }
        if (invoice.status !== 'paid') {
            throw new common_1.BadRequestException(`Cannot refund subscription invoice in status '${invoice.status}'`);
        }
        invoice.status = 'refunded';
        const audit = this.database.recordAudit({
            storeId: invoice.storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.subscription_invoice_refunded',
            entity: 'subscription_invoice',
            entityId: invoice.id,
            reason: reason.trim(),
            after: { status: 'refunded', totalPiasters: invoice.totalPiasters },
        });
        return { invoice, audit };
    }
    // ========================================================
    // Time-Boxed Read-Only Support Impersonation (FR-ADM-005)
    // ========================================================
    createImpersonationSession(adminId, adminEmail, input) {
        this.assertMandatoryReason(input.reason);
        const store = this.database.getStoreOrThrow(input.storeId);
        const duration = input.durationMinutes || 60; // Default 1 hour
        const nowMs = Date.now();
        const expiresAt = new Date(nowMs + duration * 60 * 1000).toISOString();
        const session = {
            id: `imp_${(0, node_crypto_1.randomUUID)().replace(/-/g, '')}`,
            storeId: store.id,
            staffUserId: adminId,
            staffEmail: adminEmail,
            reason: input.reason.trim(),
            consentGrantedAt: new Date(nowMs).toISOString(),
            expiresAt,
            status: 'active',
        };
        this.database.db.impersonationSessions.set(session.id, session);
        const audit = this.database.recordAudit({
            storeId: store.id,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.support_impersonation_started',
            entity: 'impersonation_session',
            entityId: session.id,
            reason: input.reason.trim(),
            after: { storeId: store.id, expiresAt, readOnly: true },
        });
        return {
            session,
            dashboardUrl: `https://app.matjary.com/?impersonateToken=${session.id}&readonly=true`,
            audit,
        };
    }
    getImpersonationSession(sessionId) {
        const session = this.database.db.impersonationSessions.get(sessionId);
        if (!session) {
            throw new common_1.NotFoundException('Impersonation session not found');
        }
        if (session.status !== 'active' || Date.parse(session.expiresAt) <= Date.now()) {
            session.status = 'expired';
            throw new common_1.BadRequestException('Impersonation session has expired or been revoked');
        }
        return session;
    }
    revokeImpersonationSession(adminId, sessionId) {
        const session = this.database.db.impersonationSessions.get(sessionId);
        if (!session) {
            throw new common_1.NotFoundException('Impersonation session not found');
        }
        session.status = 'revoked';
        this.database.recordAudit({
            storeId: session.storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.support_impersonation_revoked',
            entity: 'impersonation_session',
            entityId: session.id,
            after: { status: 'revoked' },
        });
        return { revoked: true, session };
    }
    // ========================================================
    // Support Ticketing & Live Chat Context (FR-ADM-008)
    // ========================================================
    createSupportTicket(storeId, merchantUserId, merchantPhone, input) {
        const store = this.database.getStoreOrThrow(storeId);
        if (!input.subject || !input.message) {
            throw new common_1.BadRequestException('Subject and message are required for support ticket');
        }
        const ticket = {
            id: `tkt_${(0, node_crypto_1.randomUUID)().slice(0, 8)}`,
            storeId,
            merchantUserId,
            merchantPhone,
            subject: input.subject,
            message: input.message,
            status: 'open',
            priority: input.priority || 'medium',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        this.database.db.supportTickets.set(ticket.id, ticket);
        return ticket;
    }
    listSupportTickets(status) {
        const tickets = Array.from(this.database.db.supportTickets.values());
        const filtered = status ? tickets.filter((t) => t.status === status) : tickets;
        return filtered.map((t) => {
            const store = this.database.db.stores.get(t.storeId);
            const sub = this.database.db.subscriptions.get(t.storeId);
            return {
                ...t,
                merchantContext: {
                    storeName: store?.name,
                    subdomain: store?.subdomain,
                    planCode: sub?.planCode,
                    storeStatus: store?.status,
                },
            };
        });
    }
    updateSupportTicket(adminId, ticketId, status) {
        const ticket = this.database.db.supportTickets.get(ticketId);
        if (!ticket)
            throw new common_1.NotFoundException('Support ticket not found');
        ticket.status = status;
        ticket.updatedAt = new Date().toISOString();
        this.database.recordAudit({
            storeId: ticket.storeId,
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.support_ticket_updated',
            entity: 'support_ticket',
            entityId: ticket.id,
            after: { status },
        });
        return ticket;
    }
    // ========================================================
    // Platform Announcements to Merchants (FR-ADM-009)
    // ========================================================
    createPlatformAnnouncement(adminId, input) {
        const announcement = {
            id: (0, node_crypto_1.randomUUID)(),
            titleAr: input.titleAr,
            titleEn: input.titleEn,
            bodyAr: input.bodyAr,
            bodyEn: input.bodyEn,
            target: input.target || 'all',
            type: input.type || 'banner',
            active: true,
            startsAt: input.startsAt,
            expiresAt: input.expiresAt,
            createdAt: new Date().toISOString(),
        };
        this.database.db.platformAnnouncements.set(announcement.id, announcement);
        this.database.recordAudit({
            actorType: 'admin',
            actorId: adminId,
            action: 'admin.platform_announcement_created',
            entity: 'platform_announcement',
            entityId: announcement.id,
            after: { titleAr: announcement.titleAr, target: announcement.target },
        });
        return announcement;
    }
    listPlatformAnnouncements(activeOnly = true) {
        const all = Array.from(this.database.db.platformAnnouncements.values());
        return activeOnly ? all.filter((a) => a.active) : all;
    }
    listAuditLogs(limit = 100) {
        const cap = Math.max(1, Math.min(500, limit));
        return [...this.database.db.auditLogs].reverse().slice(0, cap);
    }
    assertMandatoryReason(reason) {
        if (!reason || reason.trim().length < 3) {
            throw new common_1.BadRequestException('Mandatory administrative reason (minimum 3 characters) is required for audit compliance (FR-ADM-002)');
        }
    }
};
exports.AdminService = AdminService;
exports.AdminService = AdminService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        entitlements_service_js_1.EntitlementsService])
], AdminService);
//# sourceMappingURL=admin.service.js.map