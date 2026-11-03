import type { DbProduct } from '@matjary/database';
import type { ApiRequest } from '../core/types.js';
import { CatalogService } from './catalog.service.js';
export declare class CatalogController {
    private readonly catalog;
    constructor(catalog: CatalogService);
    listProducts(req: ApiRequest, status?: string, categoryId?: string, tag?: string, search?: string): DbProduct[];
    createProduct(req: ApiRequest, body: unknown): DbProduct;
    getProduct(req: ApiRequest, id: string): DbProduct;
    updateProduct(req: ApiRequest, id: string, body: Partial<DbProduct>): DbProduct;
    deleteProduct(req: ApiRequest, id: string): {
        deleted: boolean;
        productId: string;
        status: "archived";
    };
    duplicateProduct(req: ApiRequest, id: string): DbProduct;
    getProductJsonLd(req: ApiRequest, id: string): {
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
    bulkAction(req: ApiRequest, body: unknown): {
        action: "delete" | "activate" | "deactivate" | "change_category" | "adjust_price_percent" | "adjust_price_fixed" | "add_tags";
        affectedCount: number;
    };
    getCsvTemplate(): {
        csv: string;
    };
    importCsv(req: ApiRequest, body: {
        csv: string;
    }): import("./catalog.service.js").CsvImportReport;
    exportCsv(req: ApiRequest): {
        csv: string;
    };
    exportProductFeed(req: ApiRequest, format: string): {
        mimeType: string;
        content: string;
    };
    listCategories(req: ApiRequest): import("@matjary/database").DbCategory[];
    createCategory(req: ApiRequest, body: unknown): import("@matjary/database").DbCategory;
    listCollections(req: ApiRequest): import("@matjary/database").DbCollection[];
    createCollection(req: ApiRequest, body: {
        titleAr: string;
        titleEn?: string;
        slug: string;
        productIds?: string[];
    }): import("@matjary/database").DbCollection;
    getCollectionProducts(req: ApiRequest, id: string): DbProduct[];
    submitReview(req: ApiRequest, body: {
        productId: string;
        customerName: string;
        customerPhone?: string;
        rating: number;
        reviewText: string;
    }): import("@matjary/database").DbProductReview;
    listReviews(req: ApiRequest, id: string, all?: string): import("@matjary/database").DbProductReview[];
    moderateReview(req: ApiRequest, id: string, body: {
        decision: 'approved' | 'rejected';
    }): import("@matjary/database").DbProductReview;
    getRecommendations(req: ApiRequest, id: string): {
        related: DbProduct[];
        crossSells: DbProduct[];
        upsells: DbProduct[];
    };
    getQuickView(req: ApiRequest, idOrSlug: string): {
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
    presignUpload(req: ApiRequest, body: {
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
}
//# sourceMappingURL=catalog.controller.d.ts.map