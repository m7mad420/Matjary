import type { DbCategory, DbCollection, DbProduct, DbProductReview } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
export interface CsvImportReport {
    totalRows: number;
    importedProducts: number;
    importedVariants: number;
    failedRows: Array<{
        rowNumber: number;
        sku?: string;
        error: string;
    }>;
    durationMs: number;
}
export declare class CatalogService {
    private readonly database;
    private readonly entitlements;
    constructor(database: DatabaseService, entitlements: EntitlementsService);
    /**
     * Generates Cartesian product of up to 3 option definitions (FR-CAT-002).
     */
    generateCartesianVariants(optionDefinitions: Array<{
        name: string;
        values: string[];
    }>, defaults: {
        baseSkuPrefix: string;
        pricePiasters: number;
        compareAtPricePiasters?: number;
        costPricePiasters?: number;
        stockQty?: number;
        weightGrams?: number;
        lowStockThreshold?: number;
    }): {
        sku: string;
        pricePiasters: number;
        compareAtPricePiasters: number | undefined;
        costPricePiasters: number | undefined;
        weightGrams: number;
        stockQty: number;
        lowStockThreshold: number;
        trackInventory: boolean;
        allowBackorder: boolean;
        options: Record<string, string>;
    }[];
    createProduct(storeId: string, actorId: string, rawInput: unknown): DbProduct;
    getProduct(storeId: string, productId: string): DbProduct;
    listProducts(storeId: string, filters?: {
        status?: string;
        categoryId?: string;
        tag?: string;
        search?: string;
    }): DbProduct[];
    updateProduct(storeId: string, actorId: string, productId: string, patch: Partial<DbProduct>): DbProduct;
    deleteProduct(storeId: string, actorId: string, productId: string): {
        deleted: boolean;
        productId: string;
        status: "archived";
    };
    /**
     * Duplicates an existing product and all its variants (FR-CAT-010).
     */
    duplicateProduct(storeId: string, actorId: string, productId: string): DbProduct;
    /**
     * Hierarchical Categories up to 3 levels (FR-CAT-005).
     */
    createCategory(storeId: string, actorId: string, rawInput: unknown): DbCategory;
    listCategories(storeId: string): DbCategory[];
    createCollection(storeId: string, actorId: string, input: {
        titleAr: string;
        titleEn?: string;
        slug: string;
        type?: 'manual' | 'smart';
        productIds?: string[];
        rules?: Array<{
            field: 'price' | 'tag' | 'category' | 'stock';
            operator: 'equals' | 'greater_than' | 'less_than' | 'contains';
            value: string | number;
        }>;
    }): DbCollection;
    /**
     * Retrieves products belonging to a collection, evaluating dynamic rules for smart collections (FR-CAT-006).
     */
    getCollectionProducts(storeId: string, collectionId: string): DbProduct[];
    listCollections(storeId: string): DbCollection[];
    /**
     * Generates schema.org/Product structured JSON-LD (FR-CAT-007).
     */
    generateProductJsonLd(storeId: string, productId: string): {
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
    /**
     * Bulk product actions: activate, deactivate, delete, change_category, adjust_price_percent, adjust_price_fixed, add_tags (FR-CAT-008).
     */
    bulkProductAction(storeId: string, actorId: string, rawInput: unknown): {
        action: "delete" | "activate" | "deactivate" | "change_category" | "adjust_price_percent" | "adjust_price_fixed" | "add_tags";
        affectedCount: number;
    };
    getCsvTemplate(): string;
    /**
     * High-throughput CSV batch parser & importer handling 5,000+ product rows with row-level validation report (FR-CAT-009, NFR-PERF-008).
     */
    importProductsCsv(storeId: string, actorId: string, csvText: string): CsvImportReport;
    exportProductsCsv(storeId: string): string;
    /**
     * Direct-to-S3 signed media upload with MIME validation, 10MB limit, EICAR malware scan,
     * WebP/AVIF & responsive sizes on isolated media-cdn.matjary.com domain (FR-CAT-003, NFR-SEC-011).
     */
    createSignedMediaUpload(storeId: string, params: {
        filename: string;
        mimeType: string;
        sizeBytes: number;
        sampleContent?: string;
    }): {
        uploadUrl: string;
        cdnOriginalUrl: string;
        cdnWebpUrl: string;
        cdnAvifUrl: string;
        responsiveSizes: Record<"thumb" | "medium" | "large", string>;
    };
    /**
     * Submits a customer product review with verified purchase detection (FR-CAT-015).
     */
    submitProductReview(storeId: string, input: {
        productId: string;
        customerName: string;
        customerPhone?: string;
        rating: number;
        reviewText: string;
    }): DbProductReview;
    listProductReviews(storeId: string, productId: string, options?: {
        includeAllStatuses?: boolean;
    }): DbProductReview[];
    moderateProductReview(storeId: string, actorId: string, reviewId: string, decision: 'approved' | 'rejected'): DbProductReview;
    /**
     * Related, upsell, and cross-sell product recommendations (FR-CAT-014).
     */
    getProductRecommendations(storeId: string, productId: string): {
        related: DbProduct[];
        crossSells: DbProduct[];
        upsells: DbProduct[];
    };
    /**
     * Quick View payload for modal and mobile sticky cart (FR-STF-012).
     */
    getQuickView(storeId: string, productIdOrSlug: string): {
        id: string;
        titleAr: string;
        titleEn: string | undefined;
        slug: string;
        badge: "featured" | "new" | "best_seller" | undefined;
        videoUrl: string | undefined;
        images: {
            url: string;
            altText?: string;
            webpUrl?: string;
        }[];
        minPricePiasters: number;
        maxPricePiasters: number;
        inStock: boolean;
        optionDefinitions: {
            name: string;
            values: string[];
        }[];
        variants: {
            id: string;
            sku: string;
            pricePiasters: number;
            stockQty: number;
            options: Record<string, string>;
        }[];
    };
    private parseCsvRow;
    private escapeCsv;
    /**
     * Generates product feeds for external ad & marketplace platforms:
     * Meta Catalog (CSV) and Google Merchant Center (RSS 2.0 XML) (FR-CAT-017).
     */
    generateProductFeed(storeId: string, format: 'meta' | 'google', baseUrl?: string): {
        mimeType: string;
        content: string;
    };
    private escapeXml;
    addLicenseKeys(storeId: string, actorId: string, productId: string, keys: string[]): number;
    dispenseLicenseKey(storeId: string, productId: string): string | null;
    validateCustomizationValues(customizationFields: DbProduct['customizationFields'], values: Record<string, string>): boolean;
    /**
     * Generates AI product description (FR-CAT-016) in Arabic and English across 5 commercial tones.
     */
    generateAiDescription(params: {
        title: string;
        category?: string;
        keywords?: string[];
        tone?: 'professional' | 'persuasive' | 'friendly' | 'luxurious' | 'concise';
        language?: 'ar' | 'en' | 'bilingual';
    }): {
        descriptionAr: string;
        descriptionEn: string;
        bulletPointsAr: string[];
        bulletPointsEn: string[];
        seoMetaAr: string;
        seoMetaEn: string;
    };
}
//# sourceMappingURL=catalog.service.d.ts.map