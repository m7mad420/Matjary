export declare class TenantIsolationError extends Error {
    readonly statusCode = 403;
    constructor(message?: string);
}
export declare class InsufficientStockError extends Error {
    readonly statusCode = 409;
    constructor(sku: string, available: number, requested: number);
}
export interface DbStore {
    id: string;
    name: string;
    nameAr?: string;
    nameEn?: string;
    subdomain: string;
    status: 'trial' | 'active' | 'suspended' | 'closed';
    category: string;
    defaultLanguage: 'ar' | 'en';
    enabledLanguages: Array<'ar' | 'en'>;
    currency: 'EGP';
    timezone: string;
    whatsappNumber: string;
    contactEmail?: string;
    contactPhone?: string;
    address?: string;
    logoUrl?: string;
    faviconUrl?: string;
    maintenanceMode: boolean;
    maintenancePassword?: string;
    closureRequestedAt?: string;
    permanentDeleteAt?: string;
    nextOrderNumber: number;
    settings: {
        codEnabled: boolean;
        codFeePiasters: number;
        codMinOrderPiasters: number;
        codMaxOrderPiasters: number;
        codGovernorateAllowlist: string[];
        minOrderPiasters: number;
        onlineCardEnabled: boolean;
        mobileWalletEnabled: boolean;
        instapayEnabled: boolean;
        instapayAddress?: string;
        hideOutOfStock: boolean;
        lowStockThreshold: number;
        kashierEnabled?: boolean;
        fawryEnabled?: boolean;
        fawryExpiryHours?: number;
        bnplEnabled?: boolean;
        bnplProviders?: Array<'valu' | 'sympl' | 'souhoola'>;
        codPartialDepositEnabled?: boolean;
        codPartialDepositType?: 'fixed' | 'percentage';
        codPartialDepositValue?: number;
        codOtpVerificationEnabled?: boolean;
        merchantAlertsWhatsapp?: {
            enabled: boolean;
            phone?: string;
            notifyOnNewOrder: boolean;
            notifyOnLowStock: boolean;
            notifyOnCancellation: boolean;
        };
        quickReplies?: Array<{
            id: string;
            shortcut: string;
            title: string;
            textAr: string;
            textEn?: string;
        }>;
        payoutSettings?: Record<string, any>;
        customerPaymentSettings?: Record<string, any>;
    };
    taxSettings: {
        taxEnabled: boolean;
        vatRatePercent: number;
        pricesIncludeVat: boolean;
        taxRegistrationNumber?: string;
    };
    pixelsConfig: {
        metaPixelId?: string;
        metaCapiAccessToken?: string;
        ga4MeasurementId?: string;
        googleAdsId?: string;
        tiktokPixelId?: string;
        snapchatPixelId?: string;
    };
    themeConfig: {
        themeId: string;
        primaryColor: string;
        accentColor: string;
        arabicFont: string;
        buttonStyle: string;
        sections: Array<{
            id: string;
            type: string;
            visible: boolean;
            settings: Record<string, unknown>;
        }>;
    };
    navigationMenus: {
        header: Array<{
            labelAr: string;
            labelEn?: string;
            url: string;
            children?: Array<{
                labelAr: string;
                labelEn?: string;
                url: string;
            }>;
        }>;
        footer: Array<{
            labelAr: string;
            labelEn?: string;
            url: string;
        }>;
    };
    checklist: {
        firstProductAdded: boolean;
        shippingConfigured: boolean;
        paymentConfigured: boolean;
        themeCustomized: boolean;
        whatsappConnected: boolean;
        storeLaunched: boolean;
    };
    announcements?: {
        bar?: {
            enabled: boolean;
            textAr: string;
            textEn?: string;
            linkUrl?: string;
            backgroundColor?: string;
            textColor?: string;
        };
        popup?: {
            enabled: boolean;
            titleAr: string;
            titleEn?: string;
            bodyAr: string;
            bodyEn?: string;
            type: 'promotion' | 'newsletter';
            delaySeconds?: number;
            discountCode?: string;
        };
    };
    checkoutSettings?: {
        orderNumberPrefix?: string;
        fields?: {
            email?: 'required' | 'optional' | 'hidden';
            lastName?: 'required' | 'optional' | 'hidden';
            addressLine2?: 'required' | 'optional' | 'hidden';
            postalCode?: 'required' | 'optional' | 'hidden';
            notes?: 'required' | 'optional' | 'hidden';
        };
        numerals?: 'western' | 'eastern';
    };
    verification?: {
        status: 'unverified' | 'pending' | 'verified' | 'rejected';
        commercialRegistrationUrl?: string;
        taxCardUrl?: string;
        nationalIdUrl?: string;
        verifiedAt?: string;
        rejectionReason?: string;
    };
    customCodeConfig?: {
        customCss?: string;
        headerScripts?: string;
        footerScripts?: string;
        active: boolean;
    };
    loyaltyProgramId?: string;
    createdAt: string;
    updatedAt: string;
}
export interface DbUser {
    id: string;
    name: string;
    phone: string;
    email?: string;
    googleId?: string;
    passwordHash: string;
    isPhoneVerified: boolean;
    isEmailVerified: boolean;
    twoFactorEnabled?: boolean;
    twoFactorSecret?: string;
    twoFactorType?: 'authenticator' | 'otp';
    createdAt: string;
}
export interface DbStoreMember {
    id: string;
    storeId: string;
    userId: string;
    role: string;
    permissions: string[];
    status: 'invited' | 'active' | 'deactivated';
    createdAt: string;
}
export interface DbCustomRole {
    id: string;
    storeId: string;
    name: string;
    permissions: string[];
    createdAt: string;
}
export interface DbSession {
    token: string;
    userId: string;
    storeId?: string;
    expiresAt: number;
    revoked: boolean;
}
export interface DbCategory {
    id: string;
    storeId: string;
    nameAr: string;
    nameEn?: string;
    slug: string;
    level: number;
    parentId?: string;
    seoTitle?: string;
    seoDescription?: string;
    createdAt: string;
}
export interface DbCollection {
    id: string;
    storeId: string;
    titleAr: string;
    titleEn?: string;
    slug: string;
    type?: 'manual' | 'smart';
    productIds: string[];
    rules?: Array<{
        field: 'price' | 'tag' | 'category' | 'stock';
        operator: 'equals' | 'greater_than' | 'less_than' | 'contains';
        value: string | number;
    }>;
    createdAt: string;
    updatedAt?: string;
}
export interface DbProductVariant {
    id: string;
    storeId: string;
    productId: string;
    sku: string;
    barcode?: string;
    pricePiasters: number;
    compareAtPricePiasters?: number;
    costPricePiasters?: number;
    weightGrams: number;
    stockQty: number;
    lowStockThreshold: number;
    trackInventory: boolean;
    allowBackorder: boolean;
    imageUrl?: string;
    options: Record<string, string>;
}
export interface DbProduct {
    id: string;
    storeId: string;
    titleAr: string;
    titleEn?: string;
    descriptionAr?: string;
    descriptionEn?: string;
    slug: string;
    status: 'active' | 'draft' | 'archived';
    tags: string[];
    categoryId?: string;
    optionDefinitions: Array<{
        name: string;
        values: string[];
    }>;
    images: Array<{
        url: string;
        altText?: string;
        webpUrl?: string;
    }>;
    videoUrl?: string;
    badge?: 'featured' | 'new' | 'best_seller';
    relatedProductIds?: string[];
    crossSellProductIds?: string[];
    seoTitle?: string;
    seoDescription?: string;
    productType?: 'physical' | 'digital' | 'service';
    digitalAssetUrl?: string;
    digitalLicenseKeys?: string[];
    customizationFields?: Array<{
        id: string;
        labelAr: string;
        labelEn?: string;
        type: 'text' | 'number' | 'file' | 'select';
        required: boolean;
        options?: string[];
    }>;
    variants: DbProductVariant[];
    createdAt: string;
    updatedAt: string;
}
export interface DbStockMovement {
    id: string;
    storeId: string;
    variantId: string;
    delta: number;
    balanceAfter: number;
    reason: string;
    referenceId?: string;
    actorId?: string;
    createdAt: string;
}
export interface DbCustomer {
    id: string;
    storeId: string;
    name: string;
    phone: string;
    email?: string;
    notes?: string;
    tags: string[];
    addresses: Array<Record<string, unknown>>;
    isBlocked: boolean;
    marketingConsent: boolean;
    consentTimestamp?: string;
    whatsappOptedOut: boolean;
    totalOrders: number;
    totalSpentPiasters: number;
    refusedDeliveriesCount?: number;
    lastOrderAt?: string;
    savedAddresses?: Array<Record<string, unknown>>;
    wishlistProductIds?: string[];
    createdAt: string;
}
export interface DbShippingZone {
    id: string;
    storeId: string;
    nameAr: string;
    nameEn?: string;
    governorateIds: string[];
    flatRatePiasters: number;
    freeShippingAbovePiasters?: number;
    extraKgRatePiasters: number;
    perItemSurchargePiasters: number;
    estimatedDeliveryAr: string;
    estimatedDeliveryEn: string;
    codAvailable: boolean;
}
export interface DbDiscountCode {
    id: string;
    storeId: string;
    code: string;
    type: 'percentage' | 'fixed_amount' | 'free_shipping';
    value: number;
    minOrderPiasters: number;
    applicableProductIds: string[];
    applicableCategoryIds: string[];
    maxTotalUses?: number;
    maxUsesPerCustomer: number;
    usedCount: number;
    usedByCustomerPhones: Record<string, number>;
    startsAt?: string;
    expiresAt?: string;
    active: boolean;
}
export interface DbOrderItem {
    id: string;
    variantId: string;
    productId: string;
    titleSnapshot: string;
    skuSnapshot: string;
    optionsSnapshot: Record<string, string>;
    unitPricePiasters: number;
    costPricePiasters: number;
    quantity: number;
    fulfilledQuantity?: number;
    customizationValues?: Record<string, string>;
    totalPiasters: number;
}
export interface DbOrderEvent {
    id: string;
    fromStatus?: string;
    toStatus: string;
    actorType: string;
    actorId?: string;
    notes?: string;
    createdAt: string;
}
export interface DbOrder {
    id: string;
    storeId: string;
    orderNumber: number;
    customerId: string;
    customerPhone: string;
    customerName: string;
    source: string;
    language: 'ar' | 'en';
    status: string;
    paymentMethod: string;
    paymentStatus: string;
    fulfilmentStatus: string;
    shippingMethod: string;
    discountCode?: string;
    subtotalPiasters: number;
    discountPiasters: number;
    shippingPiasters: number;
    codFeePiasters: number;
    taxPiasters: number;
    totalPiasters: number;
    shippingAddress: Record<string, unknown>;
    instapayReceiptUrl?: string;
    notes?: string;
    internalNotes?: string;
    unconfirmedFlagged: boolean;
    stockReserved: boolean;
    reservationExpiresAt?: number;
    depositRequiredPiasters?: number;
    depositPaidPiasters?: number;
    codBalanceDuePiasters?: number;
    fawryReferenceCode?: string;
    fawryExpiresAt?: string;
    bnplPlan?: {
        provider: 'valu' | 'sympl' | 'souhoola';
        tenureMonths: number;
        monthlyInstallmentPiasters: number;
        downPaymentPiasters: number;
    };
    riskScore?: number;
    riskFlags?: string[];
    tags?: string[];
    assignedStaffId?: string;
    assignedStaffName?: string;
    codOtpVerified?: boolean;
    returnRequest?: {
        id: string;
        status: 'requested' | 'approved' | 'rejected' | 'received' | 'completed';
        reason: string;
        items: Array<{
            sku: string;
            quantity: number;
        }>;
        refundPiasters: number;
        requestedAt: string;
        resolvedAt?: string;
    };
    customerCancellationRequested?: boolean;
    customerCancellationReason?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    items: DbOrderItem[];
    events: DbOrderEvent[];
    createdAt: string;
    updatedAt: string;
}
export interface DbPayment {
    id: string;
    storeId: string;
    orderId: string;
    method: string;
    provider: string;
    providerRef: string;
    amountPiasters: number;
    refundedPiasters: number;
    status: 'pending' | 'awaiting_manual_verification' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
    checkoutUrl?: string;
    processedEventIds: string[];
    createdAt: string;
}
export interface DbShipment {
    id: string;
    storeId: string;
    orderId: string;
    carrier: string;
    awbNumber: string;
    labelPdfUrl: string;
    trackingUrl: string;
    codAmountPiasters: number;
    status: string;
    queuedRetry: boolean;
    trackingEvents: Array<{
        status: string;
        descriptionAr: string;
        timestamp: string;
    }>;
    itemsFulfilled?: Array<{
        sku: string;
        quantity: number;
    }>;
    createdAt: string;
}
export interface DbCustomDomain {
    id: string;
    storeId: string;
    hostname: string;
    cnameTarget: string;
    txtVerificationName: string;
    txtVerificationValue: string;
    dnsStatus: 'pending' | 'verified' | 'failed';
    sslStatus: 'pending' | 'active';
    verifiedAt?: string;
    createdAt: string;
}
export interface DbStorePage {
    id: string;
    storeId: string;
    slug: string;
    titleAr: string;
    titleEn?: string;
    contentAr: string;
    contentEn?: string;
    published: boolean;
    updatedAt: string;
}
export interface DbWaConnection {
    id: string;
    storeId: string;
    wabaId: string;
    phoneNumberId: string;
    displayPhone: string;
    displayName: string;
    displayNameStatus: 'pending' | 'approved' | 'rejected';
    eventToggles: Record<string, boolean>;
    codTimeoutMinutes: number;
    messagesUsedMonth: number;
    extraCostPiastersMonth: number;
    connectedAt: string;
}
export interface DbWaTemplate {
    id: string;
    storeId: string;
    name: string;
    category: 'UTILITY' | 'MARKETING';
    language: 'ar' | 'en';
    bodyText: string;
    buttons: string[];
    metaStatus: 'pending' | 'approved' | 'rejected';
}
export interface DbWaConversation {
    id: string;
    storeId: string;
    customerPhone: string;
    customerName?: string;
    customerId?: string;
    status: 'open' | 'pending' | 'resolved';
    assignedStaffId?: string;
    assignedStaffName?: string;
    lastMessageSnippet: string;
    lastMessageAt: string;
    unreadCount: number;
    tags: string[];
    createdAt: string;
    updatedAt: string;
}
export interface DbWaMessage {
    id: string;
    storeId: string;
    conversationId?: string;
    orderId?: string;
    customerPhone: string;
    direction: 'outbound' | 'inbound';
    templateName?: string;
    content: string;
    mediaUrl?: string;
    waMessageId: string;
    status: 'sent' | 'delivered' | 'read' | 'failed';
    costPiasters: number;
    createdAt: string;
}
export interface DbSubscription {
    id: string;
    storeId: string;
    planCode: 'free_trial' | 'starter' | 'growth' | 'pro';
    billingCycle: 'monthly' | 'quarterly' | 'annual';
    status: 'trialing' | 'active' | 'past_due' | 'suspended' | 'cancelled';
    trialEndsAt?: string;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    graceEndsAt?: string;
    scheduledPlanCode?: 'starter' | 'growth' | 'pro';
    savedCardToken?: string;
    creditsPiasters: number;
    referralCode?: string;
    referredByStoreId?: string;
    addons?: Array<{
        id: string;
        type: 'whatsapp_bundle' | 'staff_seats' | 'premium_theme';
        quantity: number;
        monthlyPiasters: number;
    }>;
}
export interface DbSubscriptionInvoice {
    id: string;
    storeId: string;
    subscriptionId: string;
    invoiceNumber: string;
    planCode: string;
    netPiasters: number;
    vatPiasters: number;
    totalPiasters: number;
    paymentMethod: string;
    fawryRefCode?: string;
    status: 'paid' | 'pending' | 'refunded' | 'failed';
    issuedAt: string;
    etaSubmission?: {
        uuid?: string;
        status: 'submitted' | 'valid' | 'rejected';
        submissionDate?: string;
        receiptUrl?: string;
    };
}
export interface DbAuditLog {
    id: string;
    storeId?: string;
    actorType: 'merchant' | 'staff' | 'admin' | 'system';
    actorId: string;
    action: string;
    entity: string;
    entityType?: string;
    entityId?: string;
    reason?: string;
    before?: unknown;
    after?: unknown;
    metadata?: Record<string, unknown>;
    createdAt: string;
}
export interface DbModerationFlag {
    id: string;
    storeId: string;
    productId?: string;
    reason: string;
    status: 'open' | 'approved' | 'taken_down';
    resolvedBy?: string;
    resolutionNotes?: string;
    createdAt: string;
}
export interface DbNotification {
    id: string;
    storeId: string;
    channel: 'in_app' | 'web_push' | 'email' | 'sms' | 'whatsapp';
    recipient: string;
    event: string;
    title: string;
    body: string;
    language: 'ar' | 'en';
    status: 'queued' | 'sent' | 'delivered' | 'failed';
    attempts: number;
    read: boolean;
    createdAt: string;
}
export interface DbFeedback {
    id: string;
    storeId?: string;
    userId?: string;
    userEmail?: string;
    userPhone?: string;
    category: 'bug' | 'feature_request' | 'ux_issue' | 'payment_shipping' | 'general';
    rating: number;
    message: string;
    screen?: string;
    viewport?: string;
    userAgent?: string;
    status: 'new' | 'triaged' | 'in_progress' | 'resolved' | 'closed';
    resolutionNotes?: string;
    createdAt: string;
    updatedAt: string;
}
export interface DbBetaParticipant {
    id: string;
    storeId: string;
    storeName: string;
    subdomain: string;
    ownerName: string;
    ownerPhone: string;
    governorate: string;
    category: string;
    wave: 1 | 2 | 3;
    status: 'invited' | 'active' | 'graduated_to_launch';
    signedBetaTerms: boolean;
    termsSignedAt?: string;
    appliedPromoCode?: string;
    metrics: {
        liveStore: boolean;
        setupMinutes: number;
        ordersCount: number;
        checkoutConversionPct: number;
        whatsappCodEnabled: boolean;
        csatScore: number;
    };
}
export interface DbReturnRequest {
    id: string;
    storeId: string;
    orderId: string;
    orderNumber: number;
    customerPhone: string;
    customerName: string;
    type: 'return' | 'exchange';
    status: 'requested' | 'approved' | 'rejected' | 'received' | 'completed';
    items: Array<{
        variantId: string;
        sku: string;
        title: string;
        quantity: number;
        refundPiasters: number;
    }>;
    reason: string;
    exchangeDetails?: string;
    refundPiasters: number;
    refundMethod?: string;
    restocked: boolean;
    staffNotes?: string;
    createdAt: string;
    updatedAt: string;
}
export interface DbCodSettlement {
    id: string;
    storeId: string;
    carrier: string;
    settlementRef: string;
    status: 'pending_collection' | 'collected_by_courier' | 'settled_to_merchant' | 'disputed';
    orderIds: string[];
    totalCodPiasters: number;
    courierFeesPiasters: number;
    netPayoutPiasters: number;
    payoutDate?: string;
    bankAccountOrWallet?: string;
    createdAt: string;
    updatedAt: string;
}
export interface DbAbandonedCheckout {
    id: string;
    storeId: string;
    customerPhone: string;
    customerName?: string;
    customerEmail?: string;
    marketingConsent: boolean;
    items: Array<{
        productId: string;
        variantId: string;
        title: string;
        pricePiasters: number;
        quantity: number;
    }>;
    subtotalPiasters: number;
    recoveryUrl: string;
    recoveryDiscountCode?: string;
    recoveryStatus: 'abandoned' | 'recovery_sent' | 'recovered' | 'expired';
    recoverySentAt?: string;
    recoveredAt?: string;
    recoveredOrderId?: string;
    createdAt: string;
    updatedAt: string;
}
export interface DbNotificationTemplate {
    id: string;
    storeId: string;
    event: string;
    channel: 'email' | 'sms' | 'whatsapp';
    titleAr: string;
    titleEn?: string;
    bodyAr: string;
    bodyEn?: string;
    enabled: boolean;
    variables: string[];
}
export interface DbCourierPickup {
    id: string;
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
    pickupReference: string;
    status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
    notes?: string;
    createdAt: string;
    updatedAt: string;
}
export interface DbWaBroadcastCampaign {
    id: string;
    storeId: string;
    name: string;
    segment: 'all' | 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery';
    templateName: string;
    templateLanguage: string;
    variables: Record<string, string>;
    scheduledAt?: string;
    status: 'draft' | 'scheduled' | 'running' | 'completed' | 'cancelled';
    totalRecipients: number;
    sentCount: number;
    deliveredCount: number;
    readCount: number;
    clickCount: number;
    createdAt: string;
    updatedAt: string;
}
export interface DbProductReview {
    id: string;
    storeId: string;
    productId: string;
    customerName: string;
    customerPhone?: string;
    rating: number;
    reviewText: string;
    verifiedPurchase: boolean;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: string;
    moderatedAt?: string;
}
export interface DbBackInStockAlert {
    id: string;
    storeId: string;
    productId: string;
    variantId?: string;
    customerPhone?: string;
    customerEmail?: string;
    channel: 'whatsapp' | 'email';
    status: 'pending' | 'notified' | 'cancelled';
    createdAt: string;
    notifiedAt?: string;
}
export interface DbThemeVersion {
    id: string;
    storeId: string;
    versionNumber: number;
    name?: string;
    themeConfig: DbStore['themeConfig'];
    createdBy: string;
    createdAt: string;
}
export interface DbAutomaticDiscount {
    id: string;
    storeId: string;
    title: string;
    type: 'bxgy' | 'tiered';
    bxgyConfig?: {
        buyQuantity: number;
        buyProductId?: string;
        getQuantity: number;
        getProductId?: string;
        discountPercentage: number;
    };
    tieredTiers?: Array<{
        minQuantity: number;
        discountPercentage: number;
    }>;
    startsAt?: string;
    expiresAt?: string;
    active: boolean;
    createdAt: string;
}
export interface DbNewsletterSubscriber {
    id: string;
    storeId: string;
    email: string;
    phone?: string;
    source: 'popup' | 'footer' | 'checkout';
    status: 'subscribed' | 'unsubscribed';
    createdAt: string;
}
export interface DbSubscriptionCoupon {
    code: string;
    discountPercentage?: number;
    discountPiasters?: number;
    validUntil?: string;
    active: boolean;
}
export interface DbStoreAddon {
    id: string;
    storeId: string;
    type: 'whatsapp_bundle' | 'staff_seats' | 'premium_theme';
    quantity: number;
    monthlyPiasters: number;
    active: boolean;
    createdAt: string;
}
export interface DbPlatformAnnouncement {
    id: string;
    titleAr: string;
    titleEn?: string;
    bodyAr: string;
    bodyEn?: string;
    target: 'all' | 'trial' | 'active_subscribers';
    type: 'banner' | 'modal';
    active: boolean;
    startsAt?: string;
    expiresAt?: string;
    createdAt: string;
}
export interface DbSupportTicket {
    id: string;
    storeId: string;
    merchantUserId: string;
    merchantPhone: string;
    subject: string;
    message: string;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    createdAt: string;
    updatedAt: string;
}
export interface DbImpersonationSession {
    id: string;
    storeId: string;
    staffUserId: string;
    staffEmail: string;
    reason: string;
    consentGrantedAt: string;
    expiresAt: string;
    status: 'active' | 'revoked' | 'expired';
}
export interface EncryptedVaultRecord {
    storeId: string;
    provider: string;
    encryptedDek: string;
    ciphertext: string;
    iv: string;
    authTag: string;
    updatedAt: string;
}
export interface DbWebhookEndpoint {
    id: string;
    storeId: string;
    url: string;
    secret: string;
    eventTypes: string[];
    active: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface DbWebhookDelivery {
    id: string;
    endpointId: string;
    storeId: string;
    eventType: string;
    payload: unknown;
    statusCode?: number;
    attempt: number;
    status: 'success' | 'failed' | 'pending';
    error?: string;
    createdAt: string;
}
export interface DbApiKey {
    id: string;
    storeId: string;
    name: string;
    keyHash: string;
    keyPrefix: string;
    scopes: string[];
    rateLimitPerMin: number;
    lastUsedAt?: string;
    expiresAt?: string;
    revokedAt?: string;
    createdAt: string;
}
export interface DbGoogleSheetsConfig {
    id: string;
    storeId: string;
    spreadsheetId: string;
    sheetName: string;
    autoSyncOnNewOrder: boolean;
    lastSyncedAt?: string;
    syncedOrdersCount: number;
    createdAt: string;
}
export interface DbWaChatbotConfig {
    storeId: string;
    enabled: boolean;
    storeHoursReplyAr?: string;
    returnPolicyReplyAr?: string;
    shippingFaqReplyAr?: string;
    paymentFaqReplyAr?: string;
    handoffKeyword?: string;
}
export interface DbStockLocation {
    id: string;
    storeId: string;
    nameAr: string;
    nameEn?: string;
    address?: string;
    governorateId?: string;
    isDefault: boolean;
    active: boolean;
    createdAt: string;
}
export interface DbLocationStock {
    id: string;
    storeId: string;
    locationId: string;
    variantId: string;
    stockQty: number;
    updatedAt: string;
}
export interface DbStockTransfer {
    id: string;
    storeId: string;
    fromLocationId: string;
    toLocationId: string;
    variantId: string;
    quantity: number;
    status: 'pending' | 'completed' | 'cancelled';
    note?: string;
    createdBy: string;
    createdAt: string;
}
export interface DbDomainOrder {
    id: string;
    storeId: string;
    domainName: string;
    years: number;
    pricePiasters: number;
    status: 'pending' | 'active' | 'failed';
    registrarRef?: string;
    autoRenew: boolean;
    createdAt: string;
}
export interface DbBlogPost {
    id: string;
    storeId: string;
    titleAr: string;
    titleEn?: string;
    slug: string;
    excerptAr?: string;
    excerptEn?: string;
    contentAr: string;
    contentEn?: string;
    featuredImageUrl?: string;
    tags: string[];
    published: boolean;
    publishedAt?: string;
    authorName: string;
    seoTitle?: string;
    seoDescription?: string;
    createdAt: string;
    updatedAt: string;
}
export interface DbLoyaltyProgram {
    storeId: string;
    enabled: boolean;
    earnRatePerEgp: number;
    redeemPointsPerEgp: number;
    minPointsToRedeem: number;
    expiryDays?: number;
    updatedAt: string;
}
export interface DbLoyaltyLedger {
    id: string;
    storeId: string;
    customerId: string;
    points: number;
    type: 'earned' | 'redeemed' | 'adjusted';
    orderId?: string;
    note?: string;
    createdAt: string;
}
export interface DbAffiliate {
    id: string;
    storeId: string;
    name: string;
    code: string;
    phone: string;
    email?: string;
    commissionType: 'percentage' | 'fixed';
    commissionValue: number;
    totalClicks: number;
    totalOrders: number;
    totalGmvPiasters: number;
    totalCommissionPiasters: number;
    paidCommissionPiasters: number;
    active: boolean;
    createdAt: string;
}
export interface DbAffiliateOrder {
    id: string;
    affiliateId: string;
    storeId: string;
    orderId: string;
    orderTotalPiasters: number;
    commissionPiasters: number;
    status: 'pending' | 'approved' | 'paid';
    createdAt: string;
}
export interface DbEmailCampaign {
    id: string;
    storeId: string;
    title: string;
    subject: string;
    bodyHtml: string;
    targetSegment: 'all' | 'vip' | 'repeat' | 'inactive' | 'subscribers';
    status: 'draft' | 'scheduled' | 'sent';
    scheduledAt?: string;
    sentAt?: string;
    totalRecipients: number;
    totalDelivered: number;
    totalOpened: number;
    totalClicked: number;
    createdAt: string;
}
export interface DbEtaInvoice {
    id: string;
    storeId: string;
    orderId: string;
    invoiceNumber: string;
    etaUuid?: string;
    etaSubmissionId?: string;
    documentType: 'I' | 'C';
    receiverType: 'B' | 'P';
    receiverId?: string;
    totalAmountPiasters: number;
    totalVatPiasters: number;
    status: 'draft' | 'submitted' | 'valid' | 'rejected';
    rejectionReason?: string;
    rawEtaResponse?: Record<string, unknown>;
    createdAt: string;
    submittedAt?: string;
}
/**
 * Envelope Encryption KMS Vault (AES-256-GCM with per-record DEK encrypted under Master KEK) — NFR-SEC-007.
 */
export declare class KmsEnvelopeVault {
    private readonly masterKek;
    constructor(masterSecret?: string);
    encrypt(storeId: string, provider: string, secretJson: Record<string, unknown>): EncryptedVaultRecord;
    decrypt(record: EncryptedVaultRecord): Record<string, unknown>;
}
/**
 * MatjaryDatabase: Tenant-isolated repository enforcing PostgreSQL RLS semantics in application & test runtime.
 * Every tenant-scoped operation requires an explicit `tenantStoreId` and throws `TenantIsolationError`
 * if an entity belonging to another `storeId` is accessed or mutated (SRS CON-1, NFR-SEC-003).
 */
export declare class MatjaryDatabase {
    readonly stores: Map<string, DbStore>;
    readonly users: Map<string, DbUser>;
    readonly members: Map<string, DbStoreMember>;
    readonly customRoles: Map<string, DbCustomRole>;
    readonly sessions: Map<string, DbSession>;
    readonly otps: Map<string, {
        code: string;
        expiresAt: number;
        attempts: number;
        windowStart: number;
    }>;
    readonly resetTokens: Map<string, {
        userId: string;
        code: string;
        expiresAt: number;
    }>;
    readonly categories: Map<string, DbCategory>;
    readonly collections: Map<string, DbCollection>;
    readonly products: Map<string, DbProduct>;
    readonly productReviews: Map<string, DbProductReview>;
    readonly variants: Map<string, DbProductVariant>;
    readonly stockMovements: DbStockMovement[];
    readonly customers: Map<string, DbCustomer>;
    readonly dsrRequests: Array<{
        id: string;
        storeId: string;
        customerPhone: string;
        type: string;
        status: string;
        createdAt: string;
    }>;
    readonly shippingZones: Map<string, DbShippingZone>;
    readonly discountCodes: Map<string, DbDiscountCode>;
    readonly orders: Map<string, DbOrder>;
    readonly payments: Map<string, DbPayment>;
    readonly shipments: Map<string, DbShipment>;
    readonly courierPickups: Map<string, DbCourierPickup>;
    readonly returnRequests: Map<string, DbReturnRequest>;
    readonly codSettlements: Map<string, DbCodSettlement>;
    readonly abandonedCheckouts: Map<string, DbAbandonedCheckout>;
    readonly customNotificationTemplates: Map<string, DbNotificationTemplate>;
    readonly domains: Map<string, DbCustomDomain>;
    readonly pages: Map<string, DbStorePage>;
    readonly waConnections: Map<string, DbWaConnection>;
    readonly waTemplates: Map<string, DbWaTemplate>;
    readonly waConversations: Map<string, DbWaConversation>;
    readonly waMessages: DbWaMessage[];
    readonly waBroadcastCampaigns: Map<string, DbWaBroadcastCampaign>;
    readonly subscriptions: Map<string, DbSubscription>;
    readonly subscriptionInvoices: Map<string, DbSubscriptionInvoice>;
    readonly credentials: Map<string, EncryptedVaultRecord>;
    readonly notifications: DbNotification[];
    readonly notificationPrefs: Map<string, Record<string, string[]>>;
    readonly moderationFlags: Map<string, DbModerationFlag>;
    readonly outboxEvents: Array<{
        id: string;
        storeId?: string;
        eventType: string;
        payload: unknown;
        status: string;
        createdAt: string;
    }>;
    readonly auditLogs: DbAuditLog[];
    readonly feedbacks: Map<string, DbFeedback>;
    readonly betaParticipants: Map<string, DbBetaParticipant>;
    readonly backInStockAlerts: Map<string, DbBackInStockAlert>;
    readonly themeVersions: Map<string, DbThemeVersion>;
    readonly automaticDiscounts: Map<string, DbAutomaticDiscount>;
    readonly newsletterSubscribers: Map<string, DbNewsletterSubscriber>;
    readonly subscriptionCoupons: Map<string, DbSubscriptionCoupon>;
    readonly storeAddons: Map<string, DbStoreAddon>;
    readonly platformAnnouncements: Map<string, DbPlatformAnnouncement>;
    readonly supportTickets: Map<string, DbSupportTicket>;
    readonly impersonationSessions: Map<string, DbImpersonationSession>;
    readonly telemetryEvents: Array<{
        id: string;
        storeId?: string;
        event: string;
        category: string;
        properties: Record<string, unknown>;
        timestamp: string;
    }>;
    readonly webhookEndpoints: Map<string, DbWebhookEndpoint>;
    readonly webhookDeliveries: DbWebhookDelivery[];
    readonly apiKeys: Map<string, DbApiKey>;
    readonly googleSheetsConfigs: Map<string, DbGoogleSheetsConfig>;
    readonly waChatbotConfigs: Map<string, DbWaChatbotConfig>;
    readonly stockLocations: Map<string, DbStockLocation>;
    readonly locationStocks: Map<string, DbLocationStock>;
    readonly stockTransfers: Map<string, DbStockTransfer>;
    readonly domainOrders: Map<string, DbDomainOrder>;
    readonly blogPosts: Map<string, DbBlogPost>;
    readonly loyaltyPrograms: Map<string, DbLoyaltyProgram>;
    readonly loyaltyLedgers: DbLoyaltyLedger[];
    readonly affiliates: Map<string, DbAffiliate>;
    readonly affiliateOrders: Map<string, DbAffiliateOrder>;
    readonly emailCampaigns: Map<string, DbEmailCampaign>;
    readonly etaInvoices: Map<string, DbEtaInvoice>;
    isPublicSignupEnabled: boolean;
    readonly vault: KmsEnvelopeVault;
    /**
     * Routes query to a read-replica node if configured, ensuring horizontal scaling for 100k+ stores (NFR-SCAL-001).
     */
    getReadReplica(): MatjaryDatabase;
    constructor(seedDemo?: boolean);
    /**
     * Enforces Row-Level Security check on any tenant-owned record.
     */
    assertTenant<T extends {
        storeId?: string;
    }>(tenantStoreId: string | undefined, record: T | undefined): T;
    filterByTenant<T extends {
        storeId: string;
    }>(tenantStoreId: string | undefined, items: Iterable<T>): T[];
    /**
     * Atomic stock reservation / decrement — guarantees zero overselling under concurrent checkouts (FR-INV-003).
     */
    reserveStockAtomic(tenantStoreId: string, items: Array<{
        variantId: string;
        quantity: number;
    }>, referenceId: string, actorId?: string): void;
    restoreStockAtomic(tenantStoreId: string, items: Array<{
        variantId: string;
        quantity: number;
    }>, reason: string, referenceId: string, actorId?: string): void;
    recordAudit(entry: Omit<DbAuditLog, 'id' | 'createdAt'>): DbAuditLog;
    private seedDemoData;
    submitFeedback(input: {
        storeId?: string;
        userId?: string;
        userEmail?: string;
        userPhone?: string;
        category: 'bug' | 'feature_request' | 'ux_issue' | 'payment_shipping' | 'general';
        rating: number;
        message: string;
        screen?: string;
        viewport?: string;
        userAgent?: string;
    }): DbFeedback;
    listFeedback(filter?: {
        category?: string;
        status?: string;
        storeId?: string;
    }): DbFeedback[];
    triageFeedback(id: string, status: DbFeedback['status'], resolutionNotes?: string): DbFeedback;
    registerBetaParticipant(input: Omit<DbBetaParticipant, 'id' | 'status' | 'metrics'>): DbBetaParticipant;
    getBetaCohort(): DbBetaParticipant[];
    computeBetaExitMetrics(): {
        totalParticipants: number;
        milestone: "M5";
        status: "accepted" | "in_review";
        targets: {
            liveStorePct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            medianSetupMinutes: {
                target: number;
                actual: number;
                passed: boolean;
            };
            realOrdersCount: {
                target: number;
                actual: number;
                passed: boolean;
            };
            checkoutConversionPct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            whatsappCodAdoptionPct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            openP1Defects: {
                target: number;
                actual: number;
                passed: boolean;
            };
            storefrontAvailabilityPct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            merchantCsatScore: {
                target: number;
                actual: number;
                passed: boolean;
            };
        };
        allPassed: boolean;
    };
    convertBetaCohortToLaunchOffer(promoCode?: string): {
        convertedCount: number;
        promoCode: string;
    };
    recordTelemetryEvent(event: {
        storeId?: string;
        event: string;
        category: string;
        properties: Record<string, unknown>;
    }): {
        timestamp: string;
        storeId?: string;
        event: string;
        category: string;
        properties: Record<string, unknown>;
        id: string;
    };
    private static readonly MAP_KEYS;
    private static readonly ARRAY_KEYS;
    /**
     * Exports all multi-tenant collections into a JSON-serializable snapshot for durable disk/Postgres persistence.
     */
    serializeSnapshot(): MatjaryStateSnapshot;
    /**
     * Restores all multi-tenant collections from a persisted JSON snapshot.
     */
    hydrateSnapshot(snapshot: Partial<MatjaryStateSnapshot>): void;
}
export interface MatjaryStateSnapshot {
    version: number;
    savedAt: string;
    isPublicSignupEnabled: boolean;
    maps: Record<string, Array<[string, unknown]>>;
    arrays: Record<string, unknown[]>;
}
export declare const defaultDb: MatjaryDatabase;
//# sourceMappingURL=index.d.ts.map