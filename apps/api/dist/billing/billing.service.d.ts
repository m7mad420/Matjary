import type { PlanDefinition } from '@matjary/schemas';
import type { DbEtaInvoice, DbStoreAddon, DbSubscriptionCoupon, DbSubscriptionInvoice } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
export declare class BillingService {
    private readonly database;
    private readonly entitlements;
    private readonly notifications;
    private readonly sentRenewalReminders;
    constructor(database: DatabaseService, entitlements: EntitlementsService, notifications: NotificationsService);
    listPlans(): PlanDefinition[];
    getSubscriptionOverview(storeId: string): {
        subscription: import("@matjary/database").DbSubscription;
        plan: PlanDefinition;
        usage: {
            productsUsed: number;
            maxProducts: number;
            staffUsed: number;
            maxStaff: number;
            whatsappMessagesUsed: number;
            whatsappIncludedQuota: number;
        };
        invoices: DbSubscriptionInvoice[];
    };
    listStoreInvoices(storeId: string): DbSubscriptionInvoice[];
    /**
     * Immediate prorated upgrades & end-of-cycle downgrades via Paymob (saved card token, wallet, Fawry)
     * generating 14% VAT-compliant Egyptian subscription invoices (FR-SUB-003, 004, 007, 009).
     */
    changePlan(storeId: string, actorId: string, input: {
        targetPlanCode: 'starter' | 'growth' | 'pro';
        billingCycle?: 'monthly' | 'quarterly' | 'annual';
        paymentMethod: 'card' | 'wallet' | 'fawry';
        savedCardToken?: string;
        nowMs?: number;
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
        invoice: DbSubscriptionInvoice;
        checkoutUrl: string | undefined;
        fawryRefCode: string | undefined;
        effectiveAt?: undefined;
    }>;
    /**
     * Enters 7-day grace period after a failed/missed subscription renewal payment (FR-SUB-006).
     */
    enterGracePeriodOnFailedPayment(storeId: string, nowMs?: number): import("@matjary/database").DbSubscription;
    /**
     * Processes 7/3/1-day renewal reminders (FR-SUB-005), recurring card renewals (FR-SUB-004),
     * end-of-cycle downgrades (FR-SUB-007), and 7-day grace storefront suspension (FR-SUB-006).
     */
    processSubscriptionLifecycleSweep(nowMs?: number): Promise<{
        remindersSent: number;
        renewedCount: number;
        enteredGrace: number;
        suspendedStores: number;
    }>;
    /**
     * Generates tax-compliant 14% VAT Egyptian subscription invoice document (FR-SUB-009, NFR-LEG-005).
     */
    getSubscriptionTaxInvoiceDocument(storeId: string, invoiceId: string): {
        invoice: DbSubscriptionInvoice;
        vatRatePercent: number;
        sellerName: string;
        buyerStoreName: string;
        buyerTaxRegistrationNumber: string | undefined;
        downloadablePdfHtml: string;
    };
    private getCyclePricePiasters;
    createSubscriptionCoupon(input: {
        code: string;
        discountPercentage?: number;
        discountPiasters?: number;
        validUntil?: string;
    }): DbSubscriptionCoupon;
    applySubscriptionCoupon(code: string, rawNetPiasters: number): {
        discountPiasters: number;
        netAfterDiscountPiasters: number;
    };
    applyReferralCode(storeId: string, referralCode: string): {
        bonusCreditsPiasters: number;
        totalCreditsPiasters: number;
    };
    purchaseAddon(storeId: string, actorId: string, input: {
        type: 'whatsapp_bundle' | 'staff_seats' | 'premium_theme';
        quantity: number;
    }): DbStoreAddon;
    listStoreAddons(storeId: string): DbStoreAddon[];
    submitInvoiceToEta(storeId: string, invoiceId: string): {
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
    submitMerchantOrderToEta(storeId: string, orderId: string, etaConfig: {
        issuerTaxRegistrationNumber: string;
        clientId: string;
        clientSecret: string;
        tokenPin: string;
        receiverType?: 'B' | 'P';
        receiverTaxOrNationalId?: string;
    }): DbEtaInvoice;
    getMerchantOrderEtaInvoice(storeId: string, orderId: string): DbEtaInvoice | null;
}
//# sourceMappingURL=billing.service.d.ts.map