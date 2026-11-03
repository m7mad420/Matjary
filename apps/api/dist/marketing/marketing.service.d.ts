import type { DbDiscountCode, DbStore } from '@matjary/database';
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
}
//# sourceMappingURL=marketing.service.d.ts.map