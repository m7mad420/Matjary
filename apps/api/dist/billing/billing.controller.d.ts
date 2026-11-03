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
    submitInvoiceToEta(req: ApiRequest, id: string): {
        success: boolean;
        etaUuid: string;
        status: string;
        receiptUrl: string | undefined;
        submissionDate: string;
        etaPayload: {
            issuer: {
                address: {
                    branchID: string;
                    country: string;
                    governorate: string;
                    regionCity: string;
                    streetName: string;
                    buildingNumber: string;
                };
                type: string;
                id: string;
                name: string;
            };
            receiver: {
                address: {
                    country: string;
                    governorate: string;
                    regionCity: string;
                    streetName: string;
                    buildingNumber: string;
                };
                type: string;
                id: string;
                name: string;
            };
            documentType: string;
            documentTypeVersion: string;
            dateTimeIssued: string;
            taxpayerActivityCode: string;
            internalID: string;
            invoiceLines: {
                description: string;
                itemType: string;
                itemCode: string;
                unitType: string;
                quantity: number;
                unitValue: {
                    currencySold: string;
                    amountEGP: string;
                };
                salesTotal: string;
                netTotal: string;
                taxableItems: {
                    taxType: string;
                    amount: string;
                    subType: string;
                    rate: number;
                }[];
                total: string;
            }[];
            totalSalesAmount: string;
            totalDiscountAmount: string;
            netAmount: string;
            taxTotals: {
                taxType: string;
                amount: string;
            }[];
            totalAmount: string;
            signatures: {
                signatureType: string;
                value: string;
            }[];
        };
    };
    applyCoupon(body: {
        code: string;
        planPiasters: number;
    }): {
        discountPiasters: number;
        netAfterDiscountPiasters: number;
    };
    applyReferral(req: ApiRequest, body: {
        referralCode: string;
    }): {
        bonusCreditsPiasters: number;
        totalCreditsPiasters: number;
    };
    purchaseAddon(req: ApiRequest, body: {
        type: 'whatsapp_bundle' | 'staff_seats' | 'premium_theme';
        quantity: number;
    }): import("@matjary/database").DbStoreAddon;
    listAddons(req: ApiRequest): import("@matjary/database").DbStoreAddon[];
}
//# sourceMappingURL=billing.controller.d.ts.map