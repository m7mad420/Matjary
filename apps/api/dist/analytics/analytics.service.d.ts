import { DatabaseService } from '../core/database.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
export declare class AnalyticsService {
    private readonly database;
    private readonly inventory;
    constructor(database: DatabaseService, inventory: InventoryService);
    /**
     * Dashboard home KPIs with previous-period comparison (FR-ANL-001, FR-ANL-007).
     */
    getDashboardKpis(storeId: string, periodDays?: number, simulatedVisitors?: number, nowMs?: number): {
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
    /**
     * Sales breakdowns by Cairo day, product, category, payment method, governorate, and COD metrics (FR-ANL-002, 004).
     */
    getSalesReports(storeId: string): {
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
    /**
     * Top products, low performers, and inventory valuation reports (FR-ANL-005).
     */
    getProductsAndInventoryReports(storeId: string): {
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
    /**
     * Exports analytics reports to CSV using Africa/Cairo timezone (FR-ANL-008).
     */
    exportReportCsv(storeId: string, reportType: 'sales_by_day' | 'sales_by_product' | 'sales_by_governorate' | 'inventory'): string;
    /**
     * Conversion Funnel: sessions -> product_views -> cart_adds -> checkouts -> orders (FR-ANL-003).
     */
    getConversionFunnel(storeId: string, periodDays?: number): {
        periodDays: number;
        overallConversionPercent: number;
        stages: {
            stage: string;
            nameAr: string;
            count: number;
            conversionRatePercent: number;
        }[];
    };
    /**
     * Detailed COD performance report by governorate and courier (FR-ANL-004).
     */
    getDetailedCodPerformanceReport(storeId: string): {
        totalCodOrders: number;
        totalCollectedPiasters: number;
        totalPendingPiasters: number;
        byGovernorate: {
            governorateId: string;
            total: number;
            confirmed: number;
            delivered: number;
            returned: number;
            collectedPiasters: number;
            pendingPiasters: number;
        }[];
        byCourier: {
            carrier: string;
            total: number;
            delivered: number;
            returned: number;
            collectedPiasters: number;
            pendingPiasters: number;
        }[];
    };
    /**
     * Customer analytics: new vs returning, top customers, retention cohorts (FR-ANL-006).
     */
    getCustomerAnalyticsReport(storeId: string): {
        totalCustomers: number;
        breakdown: {
            new: {
                count: number;
                salesPiasters: number;
            };
            returning: {
                count: number;
                salesPiasters: number;
            };
        };
        retentionCohorts: {
            activeLast30DaysCount: number;
            activeLast60DaysCount: number;
            activeLast90DaysCount: number;
            retention30DayPercent: number;
        };
        topCustomers: {
            id: string;
            name: string;
            phone: string;
            totalOrders: number;
            totalSpentPiasters: number;
        }[];
    };
    /**
     * Profit reports using Cost Price (gross margin analysis) (FR-ANL-007).
     */
    getProfitAndMarginReport(storeId: string): {
        grossSalesPiasters: number;
        totalCogsPiasters: number;
        grossProfitPiasters: number;
        grossMarginPercent: number;
        productsProfitability: {
            productId: string;
            title: string;
            revenuePiasters: number;
            cogsPiasters: number;
            profitPiasters: number;
            marginPercent: number;
        }[];
    };
    /**
     * Traffic source & UTM attribution analytics (FR-ANL-009).
     */
    getTrafficSourceAnalytics(storeId: string): {
        totalAttributedOrders: number;
        sources: {
            source: string;
            ordersCount: number;
            salesPiasters: number;
        }[];
    };
    private formatCairoDay;
}
//# sourceMappingURL=analytics.service.d.ts.map