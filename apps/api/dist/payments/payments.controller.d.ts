import { type ApiRequest } from '../core/types.js';
import { PaymentsService } from './payments.service.js';
export declare class PaymentsController {
    private readonly payments;
    constructor(payments: PaymentsService);
    connectPaymob(req: ApiRequest, body: {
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
    paymobWebhook(req: ApiRequest, body: unknown, hmacQuery?: string): Promise<{
        idempotentDuplicate: boolean;
        paymentId: string;
        status: "pending" | "failed" | "paid" | "refunded" | "awaiting_manual_verification" | "partially_refunded";
        orderStatus?: undefined;
        paymentStatus?: undefined;
    } | {
        idempotentDuplicate: boolean;
        paymentId: string;
        status: "failed" | "paid";
        orderStatus: string;
        paymentStatus: string;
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
}
//# sourceMappingURL=payments.controller.d.ts.map