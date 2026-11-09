import { type ApiRequest } from '../core/types.js';
import { DatabaseService } from '../core/database.service.js';
import { StorefrontService } from './storefront.service.js';
export declare class StorefrontController {
    private readonly storefront;
    private readonly database;
    constructor(storefront: StorefrontService, database: DatabaseService);
    getBootstrap(req: ApiRequest, subdomain?: string, hostname?: string, maintenancePassword?: string): {
        id: string;
        name: string;
        nameAr: string;
        nameEn: string;
        category: string;
        subdomain: string;
        defaultLanguage: "ar" | "en";
        enabledLanguages: ("ar" | "en")[];
        currency: "EGP";
        timezone: string;
        logoUrl: string | undefined;
        faviconUrl: string | undefined;
        whatsappNumber: string;
        contactEmail: string | undefined;
        contactPhone: string | undefined;
        address: string | undefined;
        whatsappChatUrl: string;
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
        categories: import("@matjary/database").DbCategory[];
        publicPixels: {
            metaPixelId: string | undefined;
            ga4MeasurementId: string | undefined;
            googleAdsId: string | undefined;
            tiktokPixelId: string | undefined;
            snapchatPixelId: string | undefined;
        };
        customCodeConfig: {
            customCss?: string;
            headerScripts?: string;
            footerScripts?: string;
            active: boolean;
        } | undefined;
        cookieConsentRequired: boolean;
        cacheControl: string;
    };
    searchProducts(req: ApiRequest, q?: string, categoryId?: string, collectionSlug?: string, minPrice?: string, maxPrice?: string, inStockOnly?: string, sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling'): {
        id: string;
        titleAr: string;
        titleEn: string | undefined;
        descriptionAr: string | undefined;
        descriptionEn: string | undefined;
        slug: string;
        tags: string[];
        categoryId: string | undefined;
        industry: string;
        createdAt: string;
        optionDefinitions: {
            name: string;
            values: string[];
        }[];
        images: {
            url: string;
            altText?: string;
            webpUrl?: string;
        }[];
        seoTitle: string | undefined;
        seoDescription: string | undefined;
        inStock: boolean;
        orderViaWhatsappUrl: string;
        variants: {
            id: string;
            sku: string;
            pricePiasters: number;
            compareAtPricePiasters: number | undefined;
            weightGrams: number;
            inStock: boolean;
            stockQty: number | undefined;
            imageUrl: string | undefined;
            options: Record<string, string>;
        }[];
    }[];
    getPublicProduct(req: ApiRequest, slug: string): {
        jsonLd: {
            '@context': string;
            '@type': string;
            name: string;
            alternateName: string | undefined;
            description: string;
            sku: string;
            image: string[];
            brand: {
                '@type': string;
                name: string;
            };
            offers: {
                '@type': string;
                url: string;
                priceCurrency: string;
                price: string;
                availability: string;
            };
        };
        id: string;
        titleAr: string;
        titleEn: string | undefined;
        descriptionAr: string | undefined;
        descriptionEn: string | undefined;
        slug: string;
        tags: string[];
        categoryId: string | undefined;
        industry: string;
        createdAt: string;
        optionDefinitions: {
            name: string;
            values: string[];
        }[];
        images: {
            url: string;
            altText?: string;
            webpUrl?: string;
        }[];
        seoTitle: string | undefined;
        seoDescription: string | undefined;
        inStock: boolean;
        orderViaWhatsappUrl: string;
        variants: {
            id: string;
            sku: string;
            pricePiasters: number;
            compareAtPricePiasters: number | undefined;
            weightGrams: number;
            inStock: boolean;
            stockQty: number | undefined;
            imageUrl: string | undefined;
            options: Record<string, string>;
        }[];
    };
    getPublicPage(req: ApiRequest, slug: string): import("@matjary/database").DbStorePage;
    getSitemap(req: ApiRequest): string;
    getRobots(req: ApiRequest): string;
    listThemes(): import("@matjary/themes").ThemeConfig[];
    updateActiveTheme(req: ApiRequest, body: {
        name?: string;
        nameAr?: string;
        nameEn?: string;
        category?: string;
        themeId?: string;
        sections?: Array<{
            id: string;
            type: string;
            visible: boolean;
            settings: Record<string, unknown>;
        }>;
        primaryColor?: string;
        accentColor?: string;
        logoUrl?: string;
        whatsappNumber?: string;
        settings?: Record<string, any>;
    }): {
        id: string;
        name: string;
        nameAr: string;
        nameEn: string;
        category: string;
        subdomain: string;
        defaultLanguage: "ar" | "en";
        enabledLanguages: ("ar" | "en")[];
        currency: "EGP";
        timezone: string;
        logoUrl: string | undefined;
        faviconUrl: string | undefined;
        whatsappNumber: string;
        contactEmail: string | undefined;
        contactPhone: string | undefined;
        address: string | undefined;
        whatsappChatUrl: string;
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
        categories: import("@matjary/database").DbCategory[];
        publicPixels: {
            metaPixelId: string | undefined;
            ga4MeasurementId: string | undefined;
            googleAdsId: string | undefined;
            tiktokPixelId: string | undefined;
            snapchatPixelId: string | undefined;
        };
        customCodeConfig: {
            customCss?: string;
            headerScripts?: string;
            footerScripts?: string;
            active: boolean;
        } | undefined;
        cookieConsentRequired: boolean;
        cacheControl: string;
    };
    updateTheme(req: ApiRequest, body: {
        themeId?: string;
        sections?: Array<{
            id: string;
            type: string;
            visible: boolean;
            settings: Record<string, unknown>;
        }>;
    }): {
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
        edgeCache: {
            purged: boolean;
            cacheControlHeader: string;
        };
    };
    updateBranding(req: ApiRequest, body: {
        logoUrl?: string;
        faviconUrl?: string;
        primaryColor?: string;
        accentColor?: string;
        arabicFont?: string;
        buttonStyle?: string;
    }): {
        logoUrl: string | undefined;
        faviconUrl: string | undefined;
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
        edgeCache: {
            purged: boolean;
            cacheControlHeader: string;
        };
    };
    listPages(req: ApiRequest): import("@matjary/database").DbStorePage[];
    upsertPage(req: ApiRequest, body: unknown): import("@matjary/database").DbStorePage;
    deletePage(req: ApiRequest, id: string): {
        deleted: boolean;
        pageId: string;
    };
    updateMenus(req: ApiRequest, body: {
        header?: unknown[];
        footer?: Array<{
            labelAr: string;
            labelEn?: string;
            url: string;
        }>;
    }): {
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
    listDomains(req: ApiRequest): import("@matjary/database").DbCustomDomain[];
    connectDomain(req: ApiRequest, body: unknown): import("@matjary/database").DbCustomDomain;
    verifyDomain(req: ApiRequest, id: string, body?: {
        cname?: string;
        txt?: string;
    }): import("@matjary/database").DbCustomDomain;
    listThemeVersions(req: ApiRequest): import("@matjary/database").DbThemeVersion[];
    rollbackTheme(req: ApiRequest, versionId: string): {
        restoredVersion: number;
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
        edgeCache: {
            purged: boolean;
            cacheControlHeader: string;
        };
    };
    updateAnnouncements(req: ApiRequest, body: any): {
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
            type: "promotion" | "newsletter";
            delaySeconds?: number;
            discountCode?: string;
        };
    };
    getPublicAnnouncements(req: ApiRequest): {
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
            type: "promotion" | "newsletter";
            delaySeconds?: number;
            discountCode?: string;
        };
    };
}
//# sourceMappingURL=storefront.controller.d.ts.map