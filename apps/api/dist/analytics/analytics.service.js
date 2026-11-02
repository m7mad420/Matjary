"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const common_1 = require("@nestjs/common");
const money_1 = require("@matjary/money");
const database_service_js_1 = require("../core/database.service.js");
const inventory_service_js_1 = require("../inventory/inventory.service.js");
let AnalyticsService = class AnalyticsService {
    database;
    inventory;
    constructor(database, inventory) {
        this.database = database;
        this.inventory = inventory;
    }
    /**
     * Dashboard home KPIs with previous-period comparison (FR-ANL-001, FR-ANL-007).
     */
    getDashboardKpis(storeId, periodDays = 30, simulatedVisitors, nowMs = Date.now()) {
        this.database.getStoreOrThrow(storeId);
        const periodMs = Math.max(1, periodDays) * 86400 * 1000;
        const currentStart = nowMs - periodMs;
        const prevStart = currentStart - periodMs;
        const allOrders = this.database.db.filterByTenant(storeId, this.database.db.orders.values());
        const validOrders = allOrders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded' && o.paymentStatus !== 'failed');
        const currentOrders = validOrders.filter((o) => {
            const t = Date.parse(o.createdAt);
            return t >= currentStart && t <= nowMs;
        });
        const prevOrders = validOrders.filter((o) => {
            const t = Date.parse(o.createdAt);
            return t >= prevStart && t < currentStart;
        });
        const summarize = (orders, visitorsCount) => {
            const totalSalesPiasters = orders.reduce((acc, o) => acc + o.totalPiasters, 0);
            const ordersCount = orders.length;
            const averageOrderValuePiasters = ordersCount > 0 ? Math.round(totalSalesPiasters / ordersCount) : 0;
            const grossProfitPiasters = orders.reduce((acc, o) => {
                const itemsRevenue = o.subtotalPiasters - o.discountPiasters;
                const itemsCost = o.items.reduce((s, i) => s + i.costPricePiasters * i.quantity, 0);
                return acc + (itemsRevenue - itemsCost);
            }, 0);
            const visitors = Math.max(visitorsCount, ordersCount);
            const conversionRatePercent = visitors > 0 ? Number(((ordersCount / visitors) * 100).toFixed(2)) : 0;
            return {
                totalSalesPiasters,
                ordersCount,
                averageOrderValuePiasters,
                grossProfitPiasters,
                visitors,
                conversionRatePercent,
            };
        };
        const current = summarize(currentOrders, simulatedVisitors ?? Math.max(100, currentOrders.length * 20));
        const previous = summarize(prevOrders, Math.max(100, prevOrders.length * 20));
        const pctChange = (curr, prev) => prev === 0 ? (curr > 0 ? 100 : 0) : Number((((curr - prev) / prev) * 100).toFixed(2));
        return {
            periodDays,
            timezone: 'Africa/Cairo',
            currentPeriod: current,
            previousPeriod: previous,
            comparison: {
                salesGrowthPercent: pctChange(current.totalSalesPiasters, previous.totalSalesPiasters),
                ordersGrowthPercent: pctChange(current.ordersCount, previous.ordersCount),
                aovGrowthPercent: pctChange(current.averageOrderValuePiasters, previous.averageOrderValuePiasters),
            },
        };
    }
    /**
     * Sales breakdowns by Cairo day, product, category, payment method, governorate, and COD metrics (FR-ANL-002, 004).
     */
    getSalesReports(storeId) {
        const store = this.database.getStoreOrThrow(storeId);
        const tz = store.timezone || 'Africa/Cairo';
        const allOrders = this.database.db.filterByTenant(storeId, this.database.db.orders.values());
        const validOrders = allOrders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded' && o.paymentStatus !== 'failed');
        const byDayMap = new Map();
        const byProductMap = new Map();
        const byCategoryMap = new Map();
        const byPaymentMap = new Map();
        const byGovMap = new Map();
        for (const o of validOrders) {
            const dateCairo = this.formatCairoDay(o.createdAt, tz);
            const dayEntry = byDayMap.get(dateCairo) ?? { dateCairo, ordersCount: 0, salesPiasters: 0 };
            dayEntry.ordersCount += 1;
            dayEntry.salesPiasters += o.totalPiasters;
            byDayMap.set(dateCairo, dayEntry);
            const payEntry = byPaymentMap.get(o.paymentMethod) ?? {
                paymentMethod: o.paymentMethod,
                ordersCount: 0,
                salesPiasters: 0,
            };
            payEntry.ordersCount += 1;
            payEntry.salesPiasters += o.totalPiasters;
            byPaymentMap.set(o.paymentMethod, payEntry);
            const govId = String(o.shippingAddress.governorateId ?? 'unknown');
            const govNameAr = String(o.shippingAddress.governorateNameAr ?? govId);
            const govEntry = byGovMap.get(govId) ?? {
                governorateId: govId,
                governorateNameAr: govNameAr,
                ordersCount: 0,
                salesPiasters: 0,
            };
            govEntry.ordersCount += 1;
            govEntry.salesPiasters += o.totalPiasters;
            byGovMap.set(govId, govEntry);
            for (const item of o.items) {
                const prod = this.database.db.products.get(item.productId);
                const prodEntry = byProductMap.get(item.productId) ?? {
                    productId: item.productId,
                    title: prod?.titleAr ?? item.titleSnapshot,
                    unitsSold: 0,
                    salesPiasters: 0,
                    profitPiasters: 0,
                };
                prodEntry.unitsSold += item.quantity;
                prodEntry.salesPiasters += item.totalPiasters;
                prodEntry.profitPiasters += item.totalPiasters - item.costPricePiasters * item.quantity;
                byProductMap.set(item.productId, prodEntry);
                const catId = prod?.categoryId ?? 'uncategorized';
                const cat = prod?.categoryId ? this.database.db.categories.get(prod.categoryId) : undefined;
                const catEntry = byCategoryMap.get(catId) ?? {
                    categoryId: catId,
                    categoryNameAr: cat?.nameAr ?? 'غير مصنف',
                    unitsSold: 0,
                    salesPiasters: 0,
                };
                catEntry.unitsSold += item.quantity;
                catEntry.salesPiasters += item.totalPiasters;
                byCategoryMap.set(catId, catEntry);
            }
        }
        // COD performance metrics (FR-ANL-004)
        const codOrders = allOrders.filter((o) => o.paymentMethod === 'cod');
        const confirmedCod = codOrders.filter((o) => o.status !== 'pending_confirmation' && o.status !== 'cancelled').length;
        const deliveredCod = codOrders.filter((o) => o.status === 'delivered' || o.status === 'completed').length;
        const refusedOrReturnedCod = codOrders.filter((o) => o.status === 'returned_to_sender' || o.status === 'failed_attempt').length;
        return {
            timezone: tz,
            byDay: Array.from(byDayMap.values()).sort((a, b) => a.dateCairo.localeCompare(b.dateCairo)),
            byProduct: Array.from(byProductMap.values()).sort((a, b) => b.salesPiasters - a.salesPiasters),
            byCategory: Array.from(byCategoryMap.values()).sort((a, b) => b.salesPiasters - a.salesPiasters),
            byPaymentMethod: Array.from(byPaymentMap.values()).sort((a, b) => b.salesPiasters - a.salesPiasters),
            byGovernorate: Array.from(byGovMap.values()).sort((a, b) => b.salesPiasters - a.salesPiasters),
            codPerformance: {
                totalCodOrders: codOrders.length,
                confirmedCodOrders: confirmedCod,
                deliveredCodOrders: deliveredCod,
                refusedOrReturnedCodOrders: refusedOrReturnedCod,
                confirmationRatePercent: codOrders.length > 0 ? Number(((confirmedCod / codOrders.length) * 100).toFixed(2)) : 0,
                deliverySuccessRatePercent: confirmedCod > 0 ? Number(((deliveredCod / confirmedCod) * 100).toFixed(2)) : 0,
            },
        };
    }
    /**
     * Top products, low performers, and inventory valuation reports (FR-ANL-005).
     */
    getProductsAndInventoryReports(storeId) {
        const sales = this.getSalesReports(storeId);
        const soldByProd = new Map(sales.byProduct.map((p) => [p.productId, p]));
        const allProducts = this.database.db
            .filterByTenant(storeId, this.database.db.products.values())
            .filter((p) => p.status !== 'archived');
        const ranked = allProducts.map((p) => ({
            productId: p.id,
            titleAr: p.titleAr,
            slug: p.slug,
            unitsSold: soldByProd.get(p.id)?.unitsSold ?? 0,
            salesPiasters: soldByProd.get(p.id)?.salesPiasters ?? 0,
        }));
        const topProducts = [...ranked]
            .sort((a, b) => b.salesPiasters - a.salesPiasters || b.unitsSold - a.unitsSold)
            .slice(0, 10);
        const lowPerformers = [...ranked]
            .sort((a, b) => a.unitsSold - b.unitsSold || a.salesPiasters - b.salesPiasters)
            .slice(0, 10);
        return {
            topProducts,
            lowPerformers,
            lowStockVariants: this.inventory.getLowStockVariants(storeId),
            inventoryValuation: this.inventory.getValuationReport(storeId),
        };
    }
    /**
     * Exports analytics reports to CSV using Africa/Cairo timezone (FR-ANL-008).
     */
    exportReportCsv(storeId, reportType) {
        const sales = this.getSalesReports(storeId);
        if (reportType === 'sales_by_day') {
            const lines = ['\uFEFFdate_cairo,orders_count,sales_egp'];
            for (const r of sales.byDay) {
                lines.push(`${r.dateCairo},${r.ordersCount},${(0, money_1.piastersToEgp)(r.salesPiasters).toFixed(2)}`);
            }
            return lines.join('\n');
        }
        if (reportType === 'sales_by_product') {
            const lines = ['\uFEFFproduct_id,title,units_sold,sales_egp,gross_profit_egp'];
            for (const r of sales.byProduct) {
                lines.push(`${r.productId},"${r.title.replace(/"/g, '""')}",${r.unitsSold},${(0, money_1.piastersToEgp)(r.salesPiasters).toFixed(2)},${(0, money_1.piastersToEgp)(r.profitPiasters).toFixed(2)}`);
            }
            return lines.join('\n');
        }
        if (reportType === 'sales_by_governorate') {
            const lines = ['\uFEFFgovernorate_id,governorate_ar,orders_count,sales_egp'];
            for (const r of sales.byGovernorate) {
                lines.push(`${r.governorateId},"${r.governorateNameAr}",${r.ordersCount},${(0, money_1.piastersToEgp)(r.salesPiasters).toFixed(2)}`);
            }
            return lines.join('\n');
        }
        if (reportType === 'inventory') {
            const variants = this.database.db.filterByTenant(storeId, this.database.db.variants.values());
            const lines = ['\uFEFFsku,stock_qty,cost_egp,retail_egp,total_retail_value_egp'];
            for (const v of variants) {
                lines.push(`${v.sku},${v.stockQty},${(0, money_1.piastersToEgp)(v.costPricePiasters ?? 0).toFixed(2)},${(0, money_1.piastersToEgp)(v.pricePiasters).toFixed(2)},${(0, money_1.piastersToEgp)(Math.max(0, v.stockQty) * v.pricePiasters).toFixed(2)}`);
            }
            return lines.join('\n');
        }
        throw new common_1.BadRequestException(`Unsupported reportType '${reportType}'`);
    }
    formatCairoDay(isoDate, timeZone) {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(new Date(isoDate));
        const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
        const m = parts.find((p) => p.type === 'month')?.value ?? '01';
        const d = parts.find((p) => p.type === 'day')?.value ?? '01';
        return `${y}-${m}-${d}`;
    }
};
exports.AnalyticsService = AnalyticsService;
exports.AnalyticsService = AnalyticsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        inventory_service_js_1.InventoryService])
], AnalyticsService);
//# sourceMappingURL=analytics.service.js.map