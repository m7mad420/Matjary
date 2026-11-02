import type { ApiRequest } from '../core/types.js';
import { AnalyticsService } from './analytics.service.js';
export declare class AnalyticsController {
    private readonly analytics;
    constructor(analytics: AnalyticsService);
    getKpis(req: ApiRequest, periodDays?: string): {
        periodDays: number;
        timezone: string;
        currentPeriod: {
            totalSalesPiasters: number;
            ordersCount: number;
            averageOrderValuePiasters: number;
            grossProfitPiasters: number;
            visitors: number;
            conversionRatePercent: number;
        };
        previousPeriod: {
            totalSalesPiasters: number;
            ordersCount: number;
            averageOrderValuePiasters: number;
            grossProfitPiasters: number;
            visitors: number;
            conversionRatePercent: number;
        };
        comparison: {
            salesGrowthPercent: number;
            ordersGrowthPercent: number;
            aovGrowthPercent: number;
        };
    };
    getSales(req: ApiRequest): {
        timezone: string;
        byDay: {
            dateCairo: string;
            ordersCount: number;
            salesPiasters: number;
        }[];
        byProduct: {
            productId: string;
            title: string;
            unitsSold: number;
            salesPiasters: number;
            profitPiasters: number;
        }[];
        byCategory: {
            categoryId: string;
            categoryNameAr: string;
            unitsSold: number;
            salesPiasters: number;
        }[];
        byPaymentMethod: {
            paymentMethod: string;
            ordersCount: number;
            salesPiasters: number;
        }[];
        byGovernorate: {
            governorateId: string;
            governorateNameAr: string;
            ordersCount: number;
            salesPiasters: number;
        }[];
        codPerformance: {
            totalCodOrders: number;
            confirmedCodOrders: number;
            deliveredCodOrders: number;
            refusedOrReturnedCodOrders: number;
            confirmationRatePercent: number;
            deliverySuccessRatePercent: number;
        };
    };
    getProductsInventory(req: ApiRequest): {
        topProducts: {
            productId: string;
            titleAr: string;
            slug: string;
            unitsSold: number;
            salesPiasters: number;
        }[];
        lowPerformers: {
            productId: string;
            titleAr: string;
            slug: string;
            unitsSold: number;
            salesPiasters: number;
        }[];
        lowStockVariants: import("@matjary/database").DbProductVariant[];
        inventoryValuation: {
            variantsCount: number;
            totalUnits: number;
            totalCostValuationPiasters: number;
            totalRetailValuationPiasters: number;
            potentialGrossMarginPiasters: number;
        };
    };
    exportCsv(req: ApiRequest, type?: 'sales_by_day' | 'sales_by_product' | 'sales_by_governorate' | 'inventory'): {
        reportType: "inventory" | "sales_by_day" | "sales_by_product" | "sales_by_governorate";
        timezone: string;
        csv: string;
    };
}
//# sourceMappingURL=analytics.controller.d.ts.map