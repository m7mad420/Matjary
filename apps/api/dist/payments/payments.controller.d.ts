import { type ApiRequest } from '../core/types.js';
import { PaymentsService } from './payments.service.js';
export declare class PaymentsController {
    private readonly payments;
    constructor(payments: PaymentsService);
    connectPaymob(req: ApiRequest, body: {
        apiKey: string;
        integrationIdCard?: string;
        integrationIdWallet?: string;
        hmacSecret?: string;
        iframeId?: string;
    }): Promise<{
        connected: boolean;
        provider: string;
        onlineCardEnabled: boolean;
        mobileWalletEnabled: boolean;
    }>;
    listPayments(req: ApiRequest): import("@matjary/database").DbPayment[];
    uploadReceipt(req: ApiRequest, orderId: string, body: {
        receiptUrl: string;
    }): {
        orderId: string;
        instapayReceiptUrl: string;
        paymentStatus: string;
    };
    verifyInstapay(req: ApiRequest, orderId: string, body: {
        approved: boolean;
        notes?: string;
    }): Promise<{
        order: import("@matjary/database").DbOrder;
        payment: import("@matjary/database").DbPayment;
    }>;
    paymobWebhook(req: ApiRequest & {
        rawBody?: Buffer;
    }, body: unknown, hmacQuery?: string): Promise<{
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
    refund(req: ApiRequest, orderId: string, body?: {
        amountPiasters?: number;
        reason?: string;
    }): Promise<{
        refundId: string;
        refundedAmountPiasters: number;
        totalRefundedPiasters: number;
        status: "refunded" | "partially_refunded";
    }>;
    connectKashier(req: ApiRequest, body: {
        merchantId: string;
        apiKey: string;
        secretKey: string;
    }): Promise<{
        connected: boolean;
        provider: string;
        merchantId: string;
    }>;
    fawryReference(req: ApiRequest, orderId: string, body?: {
        expiryHours?: number;
    }): Promise<import("@matjary/integrations-contracts").FawryReferenceResult>;
    bnplTenure(amount: string, provider?: 'valu' | 'sympl' | 'souhoola'): import("@matjary/integrations-contracts").BnplTenureOption[];
    bnplCheckout(req: ApiRequest, orderId: string, body: {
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
    codDepositCalc(req: ApiRequest, amount: string): {
        required: boolean;
        depositPiasters: number;
        balanceDuePiasters: number;
    };
    requestCodOtp(req: ApiRequest, body: {
        phone: string;
    }): Promise<{
        required: boolean;
        sent: boolean;
        phone?: undefined;
    } | {
        required: boolean;
        sent: boolean;
        phone: string;
    }>;
    verifyCodOtp(req: ApiRequest, body: {
        phone: string;
        code: string;
    }): {
        valid: boolean;
    };
}
//# sourceMappingURL=payments.controller.d.ts.map