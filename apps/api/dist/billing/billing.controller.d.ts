import type { ApiRequest } from '../core/types.js';
import { BillingService } from './billing.service.js';
export declare class BillingController {
    private readonly billing;
    constructor(billing: BillingService);
    listPlans(): import("@matjary/schemas").PlanDefinition[];
    getOverview(req: ApiRequest): {
        subscription: import("@matjary/database").DbSubscription;
        plan: import("@matjary/schemas").PlanDefinition;
        usage: {
            productsUsed: number;
            maxProducts: number;
            staffUsed: number;
            maxStaff: number;
            whatsappMessagesUsed: number;
            whatsappIncludedQuota: number;
        };
        invoices: import("@matjary/database").DbSubscriptionInvoice[];
    };
    changePlan(req: ApiRequest, body: {
        targetPlanCode: 'starter' | 'growth' | 'pro';
        billingCycle?: 'monthly' | 'quarterly' | 'annual';
        paymentMethod: 'card' | 'wallet' | 'fawry';
        savedCardToken?: string;
    }): Promise<{
        changeType: "downgrade_scheduled";
        effectiveAt: string;
        subscription: import("@matjary/database").DbSubscription;
        proratedNetPiasters?: undefined;
        creditsAppliedPiasters?: undefined;
        invoice?: undefined;
        checkoutUrl?: undefined;
        fawryRefCode?: undefined;
    } | {
        changeType: "upgraded_immediately";
        proratedNetPiasters: number;
        creditsAppliedPiasters: number;
        subscription: import("@matjary/database").DbSubscription;
        invoice: import("@matjary/database").DbSubscriptionInvoice;
        checkoutUrl: string | undefined;
        fawryRefCode: string | undefined;
        effectiveAt?: undefined;
    }>;
    getInvoice(req: ApiRequest, id: string): {
        invoice: import("@matjary/database").DbSubscriptionInvoice;
        vatRatePercent: number;
        sellerName: string;
        buyerStoreName: string;
        buyerTaxRegistrationNumber: string | undefined;
        downloadablePdfHtml: string;
    };
}
//# sourceMappingURL=billing.controller.d.ts.map