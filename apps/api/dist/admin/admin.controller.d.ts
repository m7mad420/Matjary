import type { PlanDefinition } from '@matjary/schemas';
import type { DbModerationFlag, DbSubscriptionInvoice } from '@matjary/database';
import type { PlatformGlobalConfig } from '../core/database.service.js';
import type { ApiRequest } from '../core/types.js';
import { AdminService } from './admin.service.js';
export declare class AdminController {
    private readonly admin;
    constructor(admin: AdminService);
    getSession(req: ApiRequest): {
        authenticated: boolean;
        admin: import("../core/types.js").AdminPrincipal | undefined;
        serverTime: string;
    };
    listAuditLogs(limit?: string): import("@matjary/database").DbAuditLog[];
    listTenants(search?: string, planCode?: string, status?: string, category?: string, minGmv?: string): {
        store: import("@matjary/database").DbStore;
        subscription: import("@matjary/database").DbSubscription | undefined;
        ordersCount: number;
        gmvPiasters: number;
    }[];
    suspend(req: ApiRequest, storeId: string, body: {
        reason: string;
    }): {
        store: import("@matjary/database").DbStore;
        audit: import("@matjary/database").DbAuditLog;
    };
    reactivate(req: ApiRequest, storeId: string, body: {
        reason: string;
    }): {
        store: import("@matjary/database").DbStore;
        audit: import("@matjary/database").DbAuditLog;
    };
    extendTrial(req: ApiRequest, storeId: string, body: {
        extraDays: number;
        reason: string;
    }): {
        subscription: import("@matjary/database").DbSubscription;
        audit: import("@matjary/database").DbAuditLog;
    };
    changePlan(req: ApiRequest, storeId: string, body: {
        planCode: PlanDefinition['code'];
        reason: string;
    }): {
        subscription: import("@matjary/database").DbSubscription;
        audit: import("@matjary/database").DbAuditLog;
    };
    applyCredits(req: ApiRequest, storeId: string, body: {
        creditsPiasters: number;
        reason: string;
    }): {
        subscription: import("@matjary/database").DbSubscription;
        audit: import("@matjary/database").DbAuditLog;
    };
    upsertPlan(req: ApiRequest, body: {
        plan: PlanDefinition;
        reason: string;
    }): PlanDefinition;
    getMetrics(): {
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
    flagContent(body: {
        storeId: string;
        productId?: string;
        reason: string;
    }): DbModerationFlag;
    listFlags(status?: DbModerationFlag['status']): DbModerationFlag[];
    resolveFlag(req: ApiRequest, flagId: string, body: {
        action: 'approve' | 'take_down';
        reason: string;
    }): {
        flag: DbModerationFlag;
        audit: import("@matjary/database").DbAuditLog;
    };
    getConfig(): {
        config: PlatformGlobalConfig;
        themesCount: number;
        governoratesCount: number;
    };
    updateConfig(req: ApiRequest, body: {
        patch: Partial<PlatformGlobalConfig>;
        reason: string;
    }): {
        config: PlatformGlobalConfig;
        themesCount: number;
        governoratesCount: number;
    };
    listInvoices(status?: DbSubscriptionInvoice['status']): DbSubscriptionInvoice[];
    refundInvoice(req: ApiRequest, invoiceId: string, body: {
        reason: string;
    }): {
        invoice: DbSubscriptionInvoice;
        audit: import("@matjary/database").DbAuditLog;
    };
    startImpersonation(req: ApiRequest, body: {
        storeId: string;
        reason: string;
        durationMinutes?: number;
    }): {
        session: import("@matjary/database").DbImpersonationSession;
        dashboardUrl: string;
        audit: import("@matjary/database").DbAuditLog;
    };
    getImpersonation(sessionId: string): import("@matjary/database").DbImpersonationSession;
    revokeImpersonation(req: ApiRequest, sessionId: string): {
        revoked: boolean;
        session: import("@matjary/database").DbImpersonationSession;
    };
    createTicket(req: ApiRequest, body: any): import("@matjary/database").DbSupportTicket;
    listTickets(status?: string): {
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
    updateTicketStatus(req: ApiRequest, ticketId: string, body: {
        status: any;
    }): import("@matjary/database").DbSupportTicket;
    createAnnouncement(req: ApiRequest, body: any): import("@matjary/database").DbPlatformAnnouncement;
    listAnnouncements(activeOnly?: string): import("@matjary/database").DbPlatformAnnouncement[];
}
//# sourceMappingURL=admin.controller.d.ts.map