export interface PaymobMerchantCredentials {
    apiKey?: string;
    integrationIdCard?: string;
    integrationIdWallet?: string;
    integrationIdFawry?: string;
    iframeId?: string;
}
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
    credentials?: PaymobMerchantCredentials;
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
    refundPayment(providerRef: string, amountPiasters: number, apiKeyOverride?: string): Promise<{
        success: boolean;
        refundId: string;
    }>;
}
export declare class PaymobGatewayAdapter implements IPaymentGatewayAdapter {
    readonly providerName = "paymob";
    private simulateOutage;
    setOutageMode(outage: boolean): void;
    private obtainAuthToken;
    validateCredentials(apiKey: string, integrationId: string): Promise<boolean>;
    createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult>;
    chargeSavedCardToken(token: string, amountPiasters: number, reference: string): Promise<{
        providerRef: string;
        status: 'paid' | 'failed';
    }>;
    /**
     * Verifies BOTH Paymob Accept's official 20-field lexicographical HMAC-SHA512 (`{ type: "TRANSACTION", obj: ... }`)
     * AND raw JSON body HMAC-SHA512 signatures in constant time.
     */
    verifyWebhookSignature(rawPayload: string, signature: string, hmacSecret: string): boolean;
    refundPayment(providerRef: string, amountPiasters: number, apiKeyOverride?: string): Promise<{
        success: boolean;
        refundId: string;
    }>;
}
export declare class KashierGatewayAdapter implements IPaymentGatewayAdapter {
    readonly providerName = "kashier";
    private simulateOutage;
    setOutageMode(outage: boolean): void;
    validateCredentials(mid: string, apiKey: string): Promise<boolean>;
    createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult>;
    chargeSavedCardToken(token: string, amountPiasters: number, _reference: string): Promise<{
        providerRef: string;
        status: 'paid' | 'failed';
    }>;
    verifyWebhookSignature(rawPayload: string, signature: string, apiKey: string): boolean;
    refundPayment(providerRef: string, amountPiasters: number): Promise<{
        success: boolean;
        refundId: string;
    }>;
}
export interface FawryReferenceRequest {
    storeId: string;
    orderId: string;
    orderNumber: number;
    customerPhone: string;
    customerName: string;
    amountPiasters: number;
    expiryHours?: number;
}
export interface FawryReferenceResult {
    referenceCode: string;
    expiresAt: string;
    amountPiasters: number;
}
export declare class FawryOutletAdapter {
    createReferenceCode(req: FawryReferenceRequest): FawryReferenceResult;
    verifyCallbackSignature(fawryRef: string, amountPiasters: number, securityKey: string, signature: string): boolean;
}
export interface BnplTenureOption {
    provider: 'valu' | 'sympl' | 'souhoola';
    tenureMonths: number;
    downPaymentPiasters: number;
    monthlyInstallmentPiasters: number;
    adminFeePiasters: number;
    interestRatePercent: number;
}
export declare class BnplProviderAdapter {
    calculateTenureOptions(amountPiasters: number, provider?: 'valu' | 'sympl' | 'souhoola'): BnplTenureOption[];
    verifyCustomerEligibility(phone: string, _provider: 'valu' | 'sympl' | 'souhoola'): Promise<{
        eligible: boolean;
        creditLimitPiasters: number;
    }>;
    confirmBnplInstallment(phone: string, otp: string, tenureMonths: number, orderId: string): Promise<{
        success: boolean;
        transactionRef: string;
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
    apiKey?: string;
}
export interface CreateShipmentResult {
    awbNumber: string;
    labelPdfUrl: string;
    trackingUrl: string;
}
export interface CreatePickupRequestInput {
    storeId: string;
    carrier: string;
    pickupDate: string;
    timeWindow: 'morning' | 'afternoon' | 'evening';
    packageCount: number;
    warehouseAddress: {
        governorateCode: string;
        city: string;
        streetAddress: string;
        contactPhone: string;
    };
    notes?: string;
}
export interface CreatePickupResult {
    pickupId: string;
    carrierName: string;
    scheduledDate: string;
    status: 'scheduled' | 'confirmed';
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
    createPickupRequest?(input: CreatePickupRequestInput): Promise<CreatePickupResult>;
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
    cancelShipment(awbNumber: string): Promise<boolean>;
    createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult>;
}
export declare class MylerzCourierAdapter implements ICourierAdapter {
    readonly carrierName = "mylerz";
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
    createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult>;
}
export declare class AramexCourierAdapter implements ICourierAdapter {
    readonly carrierName = "aramex";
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
    createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult>;
}
export declare class JntExpressCourierAdapter implements ICourierAdapter {
    readonly carrierName = "jtexpress";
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
    createPickupRequest(input: CreatePickupRequestInput): Promise<CreatePickupResult>;
}
export interface SendMessageRequest {
    storeId: string;
    recipientPhone: string;
    templateName?: string;
    templateLanguage?: 'ar' | 'en';
    templateVariables?: Record<string, string>;
    interactiveButtons?: Array<{
        id: string;
        title: string;
    }>;
    messageText?: string;
    credentials?: {
        accessToken?: string;
        phoneNumberId?: string;
    };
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
    sendTextMessage(recipientPhone: string, text: string, storeId?: string): Promise<SendMessageResult>;
}
export declare class EgyptianSmsOtpAdapter implements IMessagingAdapter {
    private primaryDown;
    setPrimaryOutage(down: boolean): void;
    sendMessage(req: SendMessageRequest): Promise<SendMessageResult>;
    sendOtpSms(recipientPhone: string, code: string, storeId?: string): Promise<SendMessageResult>;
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
/**
 * Domain Registrar Adapter (FR-STB-009)
 * Automated domain search, registration pricing, and DNS provisioning.
 */
export declare class DomainRegistrarAdapter {
    checkAvailability(domainName: string): {
        available: boolean;
        priceEgp: number;
        currency: 'EGP';
    };
    registerDomain(params: {
        domainName: string;
        years: number;
        registrantEmail: string;
    }): {
        success: boolean;
        registrarRef: string;
        expiryDate: string;
    };
}
/**
 * Google Sheets Adapter (FR-INT-004)
 * Formats orders as a tabular 2D array matching Egyptian SME workflows.
 */
export declare class GoogleSheetsAdapter {
    static readonly HEADERS: string[];
    formatOrderRow(order: {
        orderNumber: string;
        createdAt: string;
        customerName: string;
        customerPhone: string;
        governorate: string;
        city: string;
        address: string;
        totalEgp: number;
        paymentMethod: string;
        status: string;
        awbNumber?: string;
    }): string[];
    buildFullSpreadsheetData(orders: Array<Parameters<GoogleSheetsAdapter['formatOrderRow']>[0]>): string[][];
}
/**
 * Egyptian Tax Authority (ETA) E-Invoice Adapter (FR-SET-006)
 * Prepares JSON payloads according to ETA V1.0 specifications for merchant sales.
 */
export declare class EtaEInvoiceAdapter {
    buildInvoicePayload(params: {
        issuerTaxId: string;
        issuerName: string;
        receiverType: 'B' | 'P';
        receiverId?: string;
        receiverName: string;
        items: Array<{
            itemCode: string;
            itemCodeType: 'EGS' | 'GS1';
            description: string;
            quantity: number;
            unitPricePiasters: number;
            vatPiasters: number;
        }>;
        totalAmountPiasters: number;
        totalVatPiasters: number;
        internalId: string;
    }): Record<string, unknown>;
    submitInvoice(payload: Record<string, unknown>, tokenPin: string): {
        submissionUuid: string;
        status: 'valid' | 'submitted' | 'rejected';
    };
    /**
     * Submits a 14% VAT E-Invoice directly to the Egyptian Tax Authority (ETA) OAuth2 + Document Submissions API
     * when live ETA_CLIENT_ID and ETA_CLIENT_SECRET credentials are configured (Milestone 4.2).
     */
    submitInvoiceLive(payload: Record<string, unknown>, options?: {
        clientId?: string;
        clientSecret?: string;
        tokenPin?: string;
    }): Promise<{
        submissionUuid: string;
        status: 'valid' | 'submitted' | 'rejected';
    }>;
}
/**
 * Real-time Courier Rate & ETA Comparison Engine (FR-SHP-011)
 */
export declare class CourierRateComparisonEngine {
    compareRates(params: {
        destinationGovId: string;
        weightGrams: number;
        codAmountPiasters?: number;
    }): Array<{
        carrier: 'bosta' | 'mylerz' | 'aramex' | 'jnt';
        carrierNameAr: string;
        ratePiasters: number;
        formattedRate: string;
        etaDays: string;
        isCheapest: boolean;
        isFastest: boolean;
    }>;
}
/**
 * Meta Catalog Feed Generator (FR-WAP-015)
 * Generates XML & JSON product catalog feeds conforming to Meta Commerce Manager & WhatsApp Catalog.
 */
export declare class MetaCatalogFeedGenerator {
    generateXmlFeed(storeName: string, storeUrl: string, products: Array<{
        id: string;
        title: string;
        description?: string;
        pricePiasters: number;
        imageUrl: string;
        inStock: boolean;
        brand?: string;
    }>): string;
    generateJsonFeed(storeName: string, storeUrl: string, products: Array<{
        id: string;
        title: string;
        description?: string;
        pricePiasters: number;
        imageUrl: string;
        inStock: boolean;
        brand?: string;
    }>): Record<string, unknown>;
}
/**
 * Webhook Dispatcher (FR-INT-002)
 * Generates HMAC-SHA256 signatures, manages payload packaging, and handles exponential retry headers.
 */
export declare class WebhookDispatcher {
    generateSignature(secret: string, payload: unknown, timestamp?: number): string;
    verifySignature(signature: string, secret: string, payload: unknown, toleranceSeconds?: number): boolean;
}
export declare class ProviderAdapterRegistry {
    private readonly payments;
    private readonly couriers;
    readonly fawry: FawryOutletAdapter;
    readonly bnpl: BnplProviderAdapter;
    readonly whatsapp: WhatsAppCloudAdapter;
    readonly sms: EgyptianSmsOtpAdapter;
    readonly email: SesEmailAdapter;
    readonly media: S3MediaPipelineAdapter;
    readonly cloudflare: CloudflareCustomDomainAdapter;
    readonly registrar: DomainRegistrarAdapter;
    readonly googleSheets: GoogleSheetsAdapter;
    readonly eta: EtaEInvoiceAdapter;
    readonly rateComparison: CourierRateComparisonEngine;
    readonly metaCatalog: MetaCatalogFeedGenerator;
    readonly webhooks: WebhookDispatcher;
    constructor();
    registerPaymentGateway(adapter: IPaymentGatewayAdapter): void;
    getPaymentGateway(name?: string): IPaymentGatewayAdapter;
    registerCourier(adapter: ICourierAdapter): void;
    getCourier(name?: string): ICourierAdapter;
}
//# sourceMappingURL=index.d.ts.map