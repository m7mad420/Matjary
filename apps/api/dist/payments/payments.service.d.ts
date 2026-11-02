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
     */
    handlePaymobWebhook(rawPayload: string, hmacSignature: string, explicitStoreId?: string): Promise<{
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
    private resolvePaymobHmacSecret;
}
//# sourceMappingURL=payments.service.d.ts.map