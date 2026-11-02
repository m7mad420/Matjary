export interface PaymentIntentRequest {
    storeId: string;
    orderId: string;
    amountPiasters: number;
    currency: string;
    method: 'card' | 'wallet' | 'fawry';
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    walletMsisdn?: string;
    savedCardToken?: string;
    redirectUrl: string;
}
export interface PaymentIntentResult {
    paymentId: string;
    providerRef: string;
    checkoutUrl?: string;
    iframeUrl?: string;
    referenceCode?: string;
    threeDSecureRequired: boolean;
}
export interface IPaymentGatewayAdapter {
    readonly providerName: string;
    validateCredentials(apiKey: string, integrationId: string): Promise<boolean>;
    createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult>;
    chargeSavedCardToken(token: string, amountPiasters: number, reference: string): Promise<{
        providerRef: string;
        status: 'paid' | 'failed';
    }>;
    verifyWebhookSignature(rawPayload: string, signature: string, hmacSecret: string): boolean;
    refundPayment(providerRef: string, amountPiasters: number): Promise<{
        success: boolean;
        refundId: string;
    }>;
}
export declare class PaymobGatewayAdapter implements IPaymentGatewayAdapter {
    readonly providerName = "paymob";
    private simulateOutage;
    setOutageMode(outage: boolean): void;
    validateCredentials(apiKey: string, integrationId: string): Promise<boolean>;
    createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult>;
    chargeSavedCardToken(token: string, amountPiasters: number, _reference: string): Promise<{
        providerRef: string;
        status: 'paid' | 'failed';
    }>;
    verifyWebhookSignature(rawPayload: string, signature: string, hmacSecret: string): boolean;
    refundPayment(providerRef: string, amountPiasters: number): Promise<{
        success: boolean;
        refundId: string;
    }>;
}
export interface CreateShipmentRequest {
    storeId: string;
    orderNumber: string;
    recipientName: string;
    recipientPhone: string;
    governorateCode: string;
    city: string;
    streetAddress: string;
    codAmountPiasters: number;
    packageWeightGrams?: number;
    notes?: string;
}
export interface CreateShipmentResult {
    awbNumber: string;
    labelPdfUrl: string;
    trackingUrl: string;
}
export interface ICourierAdapter {
    readonly carrierName: string;
    validateApiKey(apiKey: string): Promise<boolean>;
    createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult>;
    createBulkShipments(reqs: CreateShipmentRequest[]): Promise<CreateShipmentResult[]>;
    trackShipment(awbNumber: string): Promise<{
        status: string;
        history: Array<{
            status: string;
            timestamp: Date;
        }>;
    }>;
    cancelShipment(awbNumber: string): Promise<boolean>;
}
export declare class BostaCourierAdapter implements ICourierAdapter {
    readonly carrierName = "bosta";
    private simulateOutage;
    setOutageMode(outage: boolean): void;
    validateApiKey(apiKey: string): Promise<boolean>;
    createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult>;
    createBulkShipments(reqs: CreateShipmentRequest[]): Promise<CreateShipmentResult[]>;
    trackShipment(awbNumber: string): Promise<{
        status: string;
        history: Array<{
            status: string;
            timestamp: Date;
        }>;
    }>;
    cancelShipment(_awbNumber: string): Promise<boolean>;
}
export interface SendMessageRequest {
    storeId: string;
    recipientPhone: string;
    templateName?: string;
    templateVariables?: Record<string, string>;
    interactiveButtons?: Array<{
        id: string;
        title: string;
    }>;
    messageText?: string;
}
export interface SendMessageResult {
    messageId: string;
    status: 'sent' | 'delivered' | 'failed';
    providerUsed: string;
}
export interface IMessagingAdapter {
    sendMessage(req: SendMessageRequest): Promise<SendMessageResult>;
}
export declare class WhatsAppCloudAdapter implements IMessagingAdapter {
    private simulateOutage;
    setOutageMode(outage: boolean): void;
    verifyWebhookSignature(rawPayload: string, signatureHeader: string, appSecret: string): boolean;
    sendMessage(req: SendMessageRequest): Promise<SendMessageResult>;
}
export declare class EgyptianSmsOtpAdapter implements IMessagingAdapter {
    private primaryDown;
    setPrimaryOutage(down: boolean): void;
    sendMessage(req: SendMessageRequest): Promise<SendMessageResult>;
}
export declare class SesEmailAdapter {
    sendTransactionalEmail(params: {
        to: string;
        subject: string;
        bodyHtml: string;
        locale: 'ar' | 'en';
    }): Promise<{
        messageId: string;
        spfDkimDmarcSigned: boolean;
    }>;
}
export declare class S3MediaPipelineAdapter {
    createPresignedUpload(params: {
        storeId: string;
        filename: string;
        mimeType: string;
        sizeBytes: number;
        sampleContent?: string;
    }): {
        uploadUrl: string;
        cdnOriginalUrl: string;
        cdnWebpUrl: string;
        cdnAvifUrl: string;
        responsiveSizes: Record<'thumb' | 'medium' | 'large', string>;
    };
}
export declare class CloudflareCustomDomainAdapter {
    readonly purgedTags: string[];
    provisionCustomHostname(storeId: string, hostname: string): {
        cnameTarget: string;
        txtVerificationName: string;
        txtVerificationValue: string;
    };
    purgeStoreCacheTags(storeSubdomain: string): {
        purged: boolean;
        cacheControlHeader: string;
    };
}
export declare class ProviderAdapterRegistry {
    private readonly payments;
    private readonly couriers;
    readonly whatsapp: WhatsAppCloudAdapter;
    readonly sms: EgyptianSmsOtpAdapter;
    readonly email: SesEmailAdapter;
    readonly media: S3MediaPipelineAdapter;
    readonly cloudflare: CloudflareCustomDomainAdapter;
    constructor();
    registerPaymentGateway(adapter: IPaymentGatewayAdapter): void;
    getPaymentGateway(name?: string): IPaymentGatewayAdapter;
    registerCourier(adapter: ICourierAdapter): void;
    getCourier(name?: string): ICourierAdapter;
}
//# sourceMappingURL=index.d.ts.map