import type { DbStore } from '@matjary/database';
import type { ApiRequest } from '../core/types.js';
import { MarketingService } from './marketing.service.js';
export declare class MarketingController {
    private readonly marketing;
    constructor(marketing: MarketingService);
    listDiscounts(req: ApiRequest): import("@matjary/database").DbDiscountCode[];
    createDiscount(req: ApiRequest, body: unknown): import("@matjary/database").DbDiscountCode;
    toggleDiscount(req: ApiRequest, id: string, body: {
        active: boolean;
    }): import("@matjary/database").DbDiscountCode;
    updatePixels(req: ApiRequest, body: unknown): {
        metaPixelId: string | undefined;
        metaCapiConfigured: boolean;
        ga4MeasurementId: string | undefined;
        googleAdsId: string | undefined;
        tiktokPixelId: string | undefined;
        snapchatPixelId: string | undefined;
    };
    ingestCapiEvent(req: ApiRequest, body: {
        eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';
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
    getSettings(req: ApiRequest): {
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
    updateSettings(req: ApiRequest, body: {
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
    updateTax(req: ApiRequest, body: unknown): {
        taxEnabled: boolean;
        vatRatePercent: number;
        pricesIncludeVat: boolean;
        taxRegistrationNumber?: string;
    };
    exportStoreData(req: ApiRequest): {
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
        discountCodes: import("@matjary/database").DbDiscountCode[];
        pages: import("@matjary/database").DbStorePage[];
    };
    trackAbandoned(req: ApiRequest, body: {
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
    }): import("@matjary/database").DbAbandonedCheckout;
    listAbandoned(req: ApiRequest, status?: string): import("@matjary/database").DbAbandonedCheckout[];
    recoverAbandoned(req: ApiRequest, id: string, body?: {
        channel?: 'whatsapp' | 'email';
        discountCode?: string;
    }): Promise<{
        sent: boolean;
        channel: string;
        recoveryUrl: string;
    }>;
    createAutomaticDiscount(req: ApiRequest, body: any): import("@matjary/database").DbAutomaticDiscount;
    listAutomaticDiscounts(req: ApiRequest): import("@matjary/database").DbAutomaticDiscount[];
    evaluateAutomaticDiscounts(req: ApiRequest, body: {
        items: any[];
    }): {
        discountPiasters: number;
        appliedDiscounts: Array<{
            id: string;
            title: string;
            discountPiasters: number;
        }>;
    };
    subscribeNewsletter(req: ApiRequest, body: {
        email: string;
        phone?: string;
        source?: any;
    }): import("@matjary/database").DbNewsletterSubscriber;
    listNewsletterSubscribers(req: ApiRequest): import("@matjary/database").DbNewsletterSubscriber[];
    exportNewsletterSubscribers(req: ApiRequest): {
        csv: string;
    };
    getSocialShareLinks(req: ApiRequest, id: string): {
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
}
//# sourceMappingURL=marketing.controller.d.ts.map