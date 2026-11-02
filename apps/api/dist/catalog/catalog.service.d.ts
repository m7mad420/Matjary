import type { DbCategory, DbCollection, DbProduct } from '@matjary/database';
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
        productIds?: string[];
    }): DbCollection;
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
    private parseCsvRow;
    private escapeCsv;
}
//# sourceMappingURL=catalog.service.d.ts.map