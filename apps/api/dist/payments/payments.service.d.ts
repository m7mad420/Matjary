import type { DbOrder, DbPayment } from '@matjary/database';
import type { PaymentIntentResult } from '@matjary/integrations-contracts';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { MarketingService } from '../marketing/marketing.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
export declare class PaymentsService {
    private readonly database;
    private readonly entitlements;
    private readonly whatsapp;
    private readonly notifications;
    private readonly marketing;
    constructor(database: DatabaseService, entitlements: EntitlementsService, whatsapp: WhatsappService, notifications: NotificationsService, marketing: MarketingService);
    /**
     * Connects merchant's own Paymob API keys encrypted in KMS Envelope Vault with credential validation (FR-PAY-010, NFR-SEC-007).
     */
    connectPaymob(storeId: string, actorId: string, input: {
        apiKey: string;
        integrationIdCard: string;
        integrationIdWallet?: string;
        hmacSecret: string;
        iframeId?: string;
    }): Promise<{
        connected: boolean;
        provider: string;
        onlineCardEnabled: boolean;
        mobileWalletEnabled: boolean;
    }>;
    /**
     * Prepares online payment intent BEFORE stock is committed so if PSP is down,
     * order creation cleanly advises fallback to COD without locking stock (NFR-AVL-006).
     */
    createOnlineIntentOrThrow(params: {
        storeId: string;
        orderId: string;
        amountPiasters: number;
        method: 'card' | 'wallet' | 'fawry';
        customerName: string;
        customerPhone: string;
        customerEmail?: string;
    }): Promise<PaymentIntentResult>;
    recordOrderPayment(params: {
        storeId: string;
        order: DbOrder;
        intent?: PaymentIntentResult;
    }): DbPayment;
    /**
     * Customer uploads InstaPay transfer receipt URL (FR-PAY-008).
     */
    uploadInstapayReceipt(storeId: string, orderId: string, receiptUrl: string): {
        orderId: string;
        instapayReceiptUrl: string;
        paymentStatus: string;
    };
    /**
     * Merchant confirms or rejects manual InstaPay payment (FR-PAY-008).
     */
    verifyInstapayPayment(storeId: string, actorId: string, orderId: string, approved: boolean, notes?: string): Promise<{
        order: DbOrder;
        payment: DbPayment;
    }>;
    /**
     * HMAC-SHA512 verified, idempotent Paymob webhook callback reconciliation (FR-PAY-012, COM-003).
     * Supports both Matjary normalized webhook JSON and native Paymob Accept { type, obj } callbacks
     * (including SaaS subscription renewals and card tokenization).
     */
    handlePaymobWebhook(rawPayload: string, hmacSignature: string, explicitStoreId?: string): Promise<{
        tokenized: boolean;
        storeId: string | undefined;
        subscriptionHandled?: undefined;
        status?: undefined;
        idempotentDuplicate?: undefined;
        paymentId?: undefined;
        orderStatus?: undefined;
        paymentStatus?: undefined;
    } | {
        subscriptionHandled: boolean;
        storeId: string;
        status: "active" | "suspended" | "trialing" | "past_due" | "cancelled";
        tokenized?: undefined;
        idempotentDuplicate?: undefined;
        paymentId?: undefined;
        orderStatus?: undefined;
        paymentStatus?: undefined;
    } | {
        idempotentDuplicate: boolean;
        paymentId: string;
        status: "pending" | "failed" | "paid" | "refunded" | "awaiting_manual_verification" | "partially_refunded";
        tokenized?: undefined;
        storeId?: undefined;
        subscriptionHandled?: undefined;
        orderStatus?: undefined;
        paymentStatus?: undefined;
    } | {
        idempotentDuplicate: boolean;
        paymentId: string;
        status: "failed" | "paid";
        orderStatus: string;
        paymentStatus: string;
        tokenized?: undefined;
        storeId?: undefined;
        subscriptionHandled?: undefined;
    }>;
    /**
     * Full and partial refunds via Paymob API or manual refund record (FR-PAY-014).
     */
    refundOrderPayment(storeId: string, actorId: string, orderId: string, amountPiasters?: number, reason?: string): Promise<{
        refundId: string;
        refundedAmountPiasters: number;
        totalRefundedPiasters: number;
        status: "refunded" | "partially_refunded";
    }>;
    findPaymentByOrder(storeId: string, orderId: string): DbPayment | undefined;
    listPayments(storeId: string): DbPayment[];
    private findPaymentByProviderRef;
    private resolveMerchantPaymobCredentials;
    private resolvePaymobHmacSecret;
    /**
     * Connects merchant's Kashier payment gateway credentials (FR-PAY-005 ext).
     */
    connectKashier(storeId: string, actorId: string, input: {
        merchantId: string;
        apiKey: string;
        secretKey: string;
    }): Promise<{
        connected: boolean;
        provider: string;
        merchantId: string;
    }>;
    /**
     * Generates a 10-digit Fawry pay-at-outlet reference code with expiry (FR-PAY-007).
     */
    createFawryReference(storeId: string, orderId: string, expiryHours?: number): Promise<import("@matjary/integrations-contracts").FawryReferenceResult>;
    /**
     * Calculates BNPL installment plans for valU, Sympl, and Souhoola (FR-PAY-009).
     */
    calculateBnplTenure(amountPiasters: number, provider?: 'valu' | 'sympl' | 'souhoola'): import("@matjary/integrations-contracts").BnplTenureOption[];
    /**
     * Confirms a BNPL installment checkout transaction (FR-PAY-009).
     */
    checkoutBnpl(storeId: string, orderId: string, input: {
        provider: 'valu' | 'sympl' | 'souhoola';
        tenureMonths: number;
        phone: string;
        otp: string;
    }): Promise<{
        success: boolean;
        transactionRef: string;
        bnplPlan: {
            provider: "valu" | "sympl" | "souhoola";
            tenureMonths: number;
            monthlyInstallmentPiasters: number;
            downPaymentPiasters: number;
        };
        status: string;
    }>;
    /**
     * Calculates COD partial deposit requirement for an order (FR-PAY-013).
     */
    calculateCodPartialDeposit(storeId: string, totalPiasters: number): {
        required: boolean;
        depositPiasters: number;
        balanceDuePiasters: number;
    };
    /**
     * Requests a 4-digit OTP for COD checkout verification (FR-PAY-016).
     */
    requestCodCheckoutOtp(storeId: string, phone: string): Promise<{
        required: boolean;
        sent: boolean;
        phone?: undefined;
    } | {
        required: boolean;
        sent: boolean;
        phone: string;
    }>;
    /**
     * Verifies a COD checkout OTP (FR-PAY-016).
     */
    verifyCodCheckoutOtp(storeId: string, phone: string, code: string): boolean;
}
//# sourceMappingURL=payments.service.d.ts.map