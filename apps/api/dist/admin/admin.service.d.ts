import type { PlanDefinition } from '@matjary/schemas';
import type { DbImpersonationSession, DbModerationFlag, DbPlatformAnnouncement, DbSubscriptionInvoice, DbSupportTicket } from '@matjary/database';
import { DatabaseService, type PlatformGlobalConfig } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
export declare class AdminService {
    private readonly database;
    private readonly entitlements;
    constructor(database: DatabaseService, entitlements: EntitlementsService);
    /**
     * Lists all tenants with search and multi-criteria filters (FR-ADM-001).
     */
    listTenants(filters?: {
        search?: string;
        planCode?: string;
        status?: string;
        category?: string;
        minGmvPiasters?: number;
    }): {
        store: import("@matjary/database").DbStore;
        subscription: import("@matjary/database").DbSubscription | undefined;
        ordersCount: number;
        gmvPiasters: number;
    }[];
    /**
     * Audited administrative tenant actions — every action requires a mandatory reason (FR-ADM-002).
     */
    suspendStore(adminId: string, storeId: string, reason: string): {
        store: import("@matjary/database").DbStore;
        audit: import("@matjary/database").DbAuditLog;
    };
    reactivateStore(adminId: string, storeId: string, reason: string): {
        store: import("@matjary/database").DbStore;
        audit: import("@matjary/database").DbAuditLog;
    };
    extendTrial(adminId: string, storeId: string, extraDays: number, reason: string): {
        subscription: import("@matjary/database").DbSubscription;
        audit: import("@matjary/database").DbAuditLog;
    };
    changeStorePlan(adminId: string, storeId: string, planCode: PlanDefinition['code'], reason: string): {
        subscription: import("@matjary/database").DbSubscription;
        audit: import("@matjary/database").DbAuditLog;
    };
    applyStoreCredits(adminId: string, storeId: string, creditsPiasters: number, reason: string): {
        subscription: import("@matjary/database").DbSubscription;
        audit: import("@matjary/database").DbAuditLog;
    };
    /**
     * Dynamic plan configuration without code redeployment (FR-ADM-003).
     */
    upsertPlanConfig(adminId: string, plan: PlanDefinition, reason: string): PlanDefinition;
    /**
     * Platform-wide SaaS & Commerce KPIs: active stores, trials, MRR, churn, GMV, orders, WhatsApp usage (FR-ADM-004).
     */
    getPlatformMetrics(): {
        totalStores: number;
        activeStores: number;
        trialStores: number;
        suspendedStores: number;
        closedStores: number;
        mrrPiasters: number;
        churnRatePercent: number;
        totalOrders: number;
        totalGmvPiasters: number;
        whatsappMessagesMonth: number;
        whatsappExtraCostPiastersMonth: number;
    };
    /**
     * Content moderation flagging & Acceptable-Use Policy takedown (FR-ADM-006, NFR-LEG-003).
     */
    createModerationFlag(input: {
        storeId: string;
        productId?: string;
        reason: string;
    }): DbModerationFlag;
    listModerationFlags(status?: DbModerationFlag['status']): DbModerationFlag[];
    resolveModerationFlag(adminId: string, flagId: string, input: {
        action: 'approve' | 'take_down';
        reason: string;
    }): {
        flag: DbModerationFlag;
        audit: import("@matjary/database").DbAuditLog;
    };
    /**
     * Global platform configuration (themes, governorates, trial/grace days, admin IP allowlist) (FR-ADM-007).
     */
    getGlobalConfig(): {
        config: PlatformGlobalConfig;
        themesCount: number;
        governoratesCount: number;
    };
    updateGlobalConfig(adminId: string, patch: Partial<PlatformGlobalConfig>, reason: string): {
        config: PlatformGlobalConfig;
        themesCount: number;
        governoratesCount: number;
    };
    /**
     * Subscription payments, failed invoices & refunds management (FR-ADM-011).
     */
    listSubscriptionInvoices(status?: DbSubscriptionInvoice['status']): DbSubscriptionInvoice[];
    refundSubscriptionInvoice(adminId: string, invoiceId: string, reason: string): {
        invoice: DbSubscriptionInvoice;
        audit: import("@matjary/database").DbAuditLog;
    };
    createImpersonationSession(adminId: string, adminEmail: string, input: {
        storeId: string;
        reason: string;
        durationMinutes?: number;
    }): {
        session: DbImpersonationSession;
        dashboardUrl: string;
        audit: import("@matjary/database").DbAuditLog;
    };
    getImpersonationSession(sessionId: string): DbImpersonationSession;
    revokeImpersonationSession(adminId: string, sessionId: string): {
        revoked: boolean;
        session: DbImpersonationSession;
    };
    createSupportTicket(storeId: string, merchantUserId: string, merchantPhone: string, input: {
        subject: string;
        message: string;
        priority?: DbSupportTicket['priority'];
    }): DbSupportTicket;
    listSupportTickets(status?: string): {
        merchantContext: {
            storeName: string | undefined;
            subdomain: string | undefined;
            planCode: "starter" | "growth" | "pro" | "free_trial" | undefined;
            storeStatus: "active" | "trial" | "suspended" | "closed" | undefined;
        };
        id: string;
        storeId: string;
        merchantUserId: string;
        merchantPhone: string;
        subject: string;
        message: string;
        status: "open" | "in_progress" | "resolved" | "closed";
        priority: "low" | "medium" | "high" | "urgent";
        createdAt: string;
        updatedAt: string;
    }[];
    updateSupportTicket(adminId: string, ticketId: string, status: DbSupportTicket['status']): DbSupportTicket;
    createPlatformAnnouncement(adminId: string, input: {
        titleAr: string;
        titleEn?: string;
        bodyAr: string;
        bodyEn?: string;
        target?: 'all' | 'trial' | 'active_subscribers';
        type?: 'banner' | 'modal';
        startsAt?: string;
        expiresAt?: string;
    }): DbPlatformAnnouncement;
    listPlatformAnnouncements(activeOnly?: boolean): DbPlatformAnnouncement[];
    listAuditLogs(limit?: number): import("@matjary/database").DbAuditLog[];
    private assertMandatoryReason;
}
//# sourceMappingURL=admin.service.d.ts.map