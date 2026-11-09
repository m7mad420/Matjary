import type { DbAbandonedCheckout, DbAffiliate, DbAffiliateOrder, DbAutomaticDiscount, DbDiscountCode, DbEmailCampaign, DbNewsletterSubscriber, DbStore } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
export declare class MarketingService {
    private readonly database;
    constructor(database: DatabaseService);
    createDiscountCode(storeId: string, actorId: string, rawInput: unknown): DbDiscountCode;
    listDiscountCodes(storeId: string): DbDiscountCode[];
    toggleDiscountCode(storeId: string, actorId: string, discountId: string, active: boolean): DbDiscountCode;
    validateAndCalculateDiscount(params: {
        storeId: string;
        code: string;
        customerPhone: string;
        subtotalPiasters: number;
        shippingPiasters: number;
        items: Array<{
            productId: string;
            categoryId?: string;
            lineTotalPiasters: number;
        }>;
        nowMs?: number;
    }): {
        discount: DbDiscountCode;
        itemDiscountPiasters: number;
        shippingDiscountPiasters: number;
    };
    recordDiscountRedemption(discount: DbDiscountCode, customerPhone: string): void;
    updatePixelsConfig(storeId: string, actorId: string, rawInput: unknown): {
        metaPixelId: string | undefined;
        metaCapiConfigured: boolean;
        ga4MeasurementId: string | undefined;
        googleAdsId: string | undefined;
        tiktokPixelId: string | undefined;
        snapchatPixelId: string | undefined;
    };
    enqueueMetaCapiEvent(storeId: string, eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase', data: {
        eventId?: string;
        customerPhone?: string;
        customerEmail?: string;
        valuePiasters?: number;
        contentIds?: string[];
    }): {
        queued: boolean;
        reason: string;
        outboxEventId?: undefined;
    } | {
        queued: boolean;
        outboxEventId: `${string}-${string}-${string}-${string}-${string}`;
        reason?: undefined;
    };
    getStoreSettings(storeId: string): {
        id: string;
        name: string;
        subdomain: string;
        defaultLanguage: "ar" | "en";
        enabledLanguages: ("ar" | "en")[];
        currency: "EGP";
        timezone: string;
        whatsappNumber: string;
        contactEmail: string | undefined;
        contactPhone: string | undefined;
        address: string | undefined;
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
            bnplProviders?: Array<"valu" | "sympl" | "souhoola">;
            codPartialDepositEnabled?: boolean;
            codPartialDepositType?: "fixed" | "percentage";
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
    };
    updateStoreSettings(storeId: string, actorId: string, patch: {
        name?: string;
        defaultLanguage?: 'ar' | 'en';
        enabledLanguages?: Array<'ar' | 'en'>;
        whatsappNumber?: string;
        contactEmail?: string;
        contactPhone?: string;
        address?: string;
        settings?: Partial<DbStore['settings']>;
    }): {
        id: string;
        name: string;
        subdomain: string;
        defaultLanguage: "ar" | "en";
        enabledLanguages: ("ar" | "en")[];
        currency: "EGP";
        timezone: string;
        whatsappNumber: string;
        contactEmail: string | undefined;
        contactPhone: string | undefined;
        address: string | undefined;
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
            bnplProviders?: Array<"valu" | "sympl" | "souhoola">;
            codPartialDepositEnabled?: boolean;
            codPartialDepositType?: "fixed" | "percentage";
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
    };
    updateTaxSettings(storeId: string, actorId: string, rawInput: unknown): {
        taxEnabled: boolean;
        vatRatePercent: number;
        pricesIncludeVat: boolean;
        taxRegistrationNumber?: string;
    };
    /**
     * Full store data portability export in open JSON/CSV format (FR-SET-007, NFR-POR-002).
     */
    exportFullStoreData(storeId: string, actorId: string): {
        exportedAt: string;
        store: {
            id: string;
            name: string;
            subdomain: string;
            defaultLanguage: "ar" | "en";
            enabledLanguages: ("ar" | "en")[];
            currency: "EGP";
            timezone: string;
            whatsappNumber: string;
            contactEmail: string | undefined;
            contactPhone: string | undefined;
            address: string | undefined;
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
                bnplProviders?: Array<"valu" | "sympl" | "souhoola">;
                codPartialDepositEnabled?: boolean;
                codPartialDepositType?: "fixed" | "percentage";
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
        };
        categories: import("@matjary/database").DbCategory[];
        products: import("@matjary/database").DbProduct[];
        customers: import("@matjary/database").DbCustomer[];
        orders: import("@matjary/database").DbOrder[];
        shippingZones: import("@matjary/database").DbShippingZone[];
        discountCodes: DbDiscountCode[];
        pages: import("@matjary/database").DbStorePage[];
    };
    getDiscount(storeId: string, discountId: string): DbDiscountCode;
    /**
     * Records an abandoned checkout session (FR-MKT-003).
     */
    recordAbandonedCheckout(storeId: string, input: {
        customerPhone: string;
        customerName?: string;
        customerEmail?: string;
        marketingConsent?: boolean;
        items: Array<{
            productId: string;
            variantId: string;
            title: string;
            pricePiasters: number;
            quantity: number;
        }>;
        subtotalPiasters: number;
        recoveryDiscountCode?: string;
    }): DbAbandonedCheckout;
    /**
     * Lists abandoned checkouts for a store with optional status filtering.
     */
    listAbandonedCheckouts(storeId: string, status?: string): DbAbandonedCheckout[];
    /**
     * Dispatches automated, consent-based abandoned cart recovery message via WhatsApp or Email (FR-WAP-010).
     */
    triggerAbandonedCartRecovery(storeId: string, abandonedId: string, channel?: 'whatsapp' | 'email', discountCode?: string): Promise<{
        sent: boolean;
        channel: string;
        recoveryUrl: string;
    }>;
    /**
     * Marks an abandoned checkout as successfully recovered when converted into an order (FR-MKT-003).
     */
    markAbandonedCartRecovered(storeId: string, abandonedId: string, orderId: string): DbAbandonedCheckout;
    createAutomaticDiscount(storeId: string, actorId: string, input: {
        title: string;
        type: 'bxgy' | 'tiered';
        bxgyConfig?: DbAutomaticDiscount['bxgyConfig'];
        tieredTiers?: DbAutomaticDiscount['tieredTiers'];
        startsAt?: string;
        expiresAt?: string;
        active?: boolean;
    }): DbAutomaticDiscount;
    listAutomaticDiscounts(storeId: string): DbAutomaticDiscount[];
    evaluateAutomaticDiscounts(storeId: string, cartItems: Array<{
        productId: string;
        variantId: string;
        quantity: number;
        unitPricePiasters: number;
    }>): {
        discountPiasters: number;
        appliedDiscounts: Array<{
            id: string;
            title: string;
            discountPiasters: number;
        }>;
    };
    subscribeNewsletter(storeId: string, input: {
        email: string;
        phone?: string;
        source?: 'popup' | 'footer' | 'checkout';
    }): DbNewsletterSubscriber;
    listNewsletterSubscribers(storeId: string): DbNewsletterSubscriber[];
    exportNewsletterSubscribersCsv(storeId: string): string;
    getSocialShareLinks(storeId: string, productId: string): {
        productTitle: string;
        productUrl: string;
        shareText: string;
        channels: {
            whatsapp: string;
            facebook: string;
            twitter: string;
            telegram: string;
            pinterest: string;
        };
    };
    createAffiliate(storeId: string, actorId: string, input: {
        name: string;
        code: string;
        phone: string;
        email?: string;
        commissionType: 'percentage' | 'fixed';
        commissionValue: number;
    }): DbAffiliate;
    listAffiliates(storeId: string): DbAffiliate[];
    recordAffiliateClick(storeId: string, code: string): boolean;
    attributeOrderToAffiliate(storeId: string, orderId: string, code: string, orderTotalPiasters: number): DbAffiliateOrder | null;
    recordAffiliatePayout(storeId: string, actorId: string, affiliateId: string, payoutPiasters: number): DbAffiliate;
    createEmailCampaign(storeId: string, actorId: string, input: {
        title: string;
        subject: string;
        bodyHtml: string;
        targetSegment?: 'all' | 'vip' | 'repeat' | 'inactive' | 'subscribers';
    }): DbEmailCampaign;
    listEmailCampaigns(storeId: string): DbEmailCampaign[];
    sendEmailCampaign(storeId: string, actorId: string, campaignId: string): DbEmailCampaign;
}
//# sourceMappingURL=marketing.service.d.ts.map