import type { DbCustomDomain, DbStore, DbStorePage, DbThemeVersion } from '@matjary/database';
import { CatalogService } from '../catalog/catalog.service.js';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
export interface StorefrontSearchQuery {
    q?: string;
    categoryId?: string;
    collectionSlug?: string;
    minPricePiasters?: number;
    maxPricePiasters?: number;
    options?: Record<string, string>;
    inStockOnly?: boolean;
    sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling';
}
export declare class StorefrontService {
    private readonly database;
    private readonly entitlements;
    private readonly catalog;
    constructor(database: DatabaseService, entitlements: EntitlementsService, catalog: CatalogService);
    /**
     * Resolves public storefront by storeId, subdomain, or verified custom domain,
     * enforcing suspended store gate (FR-SUB-006) & maintenance password gate (FR-ONB-014).
     */
    resolvePublicStore(params: {
        storeId?: string;
        subdomain?: string;
        hostname?: string;
        maintenancePassword?: string;
    }): DbStore;
    getPublicStoreBootstrap(params: {
        storeId?: string;
        subdomain?: string;
        hostname?: string;
        maintenancePassword?: string;
    }): {
        id: string;
        name: string;
        subdomain: string;
        defaultLanguage: "ar" | "en";
        enabledLanguages: ("ar" | "en")[];
        currency: "EGP";
        timezone: string;
        logoUrl: string | undefined;
        faviconUrl: string | undefined;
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
        categories: import("@matjary/database").DbCategory[];
        publicPixels: {
            metaPixelId: string | undefined;
            ga4MeasurementId: string | undefined;
            googleAdsId: string | undefined;
            tiktokPixelId: string | undefined;
            snapchatPixelId: string | undefined;
        };
        cookieConsentRequired: boolean;
        cacheControl: string;
    };
    /**
     * Typo-tolerant Arabic & English product search, multi-facet filtering, and sorting (FR-STF-003, 004).
     */
    searchPublicProducts(storeId: string, query?: StorefrontSearchQuery, maintenancePassword?: string): {
        id: string;
        titleAr: string;
        titleEn: string | undefined;
        descriptionAr: string | undefined;
        descriptionEn: string | undefined;
        slug: string;
        tags: string[];
        categoryId: string | undefined;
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
    getPublicProductBySlug(storeId: string, slug: string, maintenancePassword?: string): {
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
    getPublicPage(storeId: string, slug: string, maintenancePassword?: string): DbStorePage;
    generateSitemapXml(storeId: string): string;
    generateRobotsTxt(storeId: string): string;
    listAvailableThemes(): import("@matjary/themes").ThemeConfig[];
    updateThemeAndSections(storeId: string, actorId: string, input: {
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
    listThemeVersions(storeId: string): DbThemeVersion[];
    rollbackThemeVersion(storeId: string, actorId: string, versionId: string): {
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
    updateAnnouncementsAndPopups(storeId: string, actorId: string, config: NonNullable<DbStore['announcements']>): {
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
    getAnnouncementsAndPopups(storeId: string): {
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
    updateBranding(storeId: string, actorId: string, branding: {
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
    upsertPage(storeId: string, actorId: string, rawInput: unknown): DbStorePage;
    listPages(storeId: string): DbStorePage[];
    deletePage(storeId: string, actorId: string, pageId: string): {
        deleted: boolean;
        pageId: string;
    };
    getLegalTemplates(): import("@matjary/themes").LegalPageTemplate[];
    updateNavigationMenus(storeId: string, actorId: string, menus: {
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
    /**
     * Connects custom domain with Cloudflare DNS CNAME & TXT verification instructions (FR-STB-008).
     */
    connectCustomDomain(storeId: string, actorId: string, rawInput: unknown): DbCustomDomain;
    /**
     * Verifies DNS CNAME / TXT records and automatically activates SSL certificate (FR-STB-008).
     */
    verifyCustomDomainDns(storeId: string, actorId: string, domainId: string, dnsRecords?: {
        cname?: string;
        txt?: string;
    }): DbCustomDomain;
    getDomain(storeId: string, domainId: string): DbCustomDomain;
    listCustomDomains(storeId: string): DbCustomDomain[];
    private toPublicProduct;
    private isProductInStock;
    private minVariantPrice;
    private collectDescendantCategoryIds;
    private computeProductSoldCounts;
}
//# sourceMappingURL=storefront.service.d.ts.map