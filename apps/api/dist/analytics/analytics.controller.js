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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const analytics_service_js_1 = require("./analytics.service.js");
let AnalyticsController = class AnalyticsController {
    analytics;
    constructor(analytics) {
        this.analytics = analytics;
    }
    getKpis(req, periodDays) {
        return this.analytics.getDashboardKpis(req.storeId, periodDays ? Number(periodDays) : 30);
    }
    getSales(req) {
        return this.analytics.getSalesReports(req.storeId);
    }
    getProductsInventory(req) {
        return this.analytics.getProductsAndInventoryReports(req.storeId);
    }
    getFunnel(req, periodDays) {
        return this.analytics.getConversionFunnel(req.storeId, periodDays ? Number(periodDays) : 30);
    }
    getCodDetailed(req) {
        return this.analytics.getDetailedCodPerformanceReport(req.storeId);
    }
    getCustomerReport(req) {
        return this.analytics.getCustomerAnalyticsReport(req.storeId);
    }
    getProfitMargin(req) {
        return this.analytics.getProfitAndMarginReport(req.storeId);
    }
    getTrafficSources(req) {
        return this.analytics.getTrafficSourceAnalytics(req.storeId);
    }
    exportCsv(req, type = 'sales_by_day') {
        return {
            reportType: type,
            timezone: 'Africa/Cairo',
            csv: this.analytics.exportReportCsv(req.storeId, type),
        };
    }
};
exports.AnalyticsController = AnalyticsController;
__decorate([
    (0, common_1.Get)('kpis'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Dashboard KPIs with previous-period growth comparison' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('periodDays')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getKpis", null);
__decorate([
    (0, common_1.Get)('sales'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Sales breakdowns by Cairo day, product, category, payment method, governorate, and COD' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getSales", null);
__decorate([
    (0, common_1.Get)('products-inventory'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Top products, low performers, low-stock variants, and valuation report' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getProductsInventory", null);
__decorate([
    (0, common_1.Get)('funnel'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Conversion Funnel: sessions -> views -> cart -> checkout -> purchase (FR-ANL-003)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('periodDays')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getFunnel", null);
__decorate([
    (0, common_1.Get)('cod-detailed'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Detailed COD performance report by governorate and courier (FR-ANL-004)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getCodDetailed", null);
__decorate([
    (0, common_1.Get)('customers-report'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Customer analytics: new vs returning, top spenders, 30/60/90-day retention (FR-ANL-006)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getCustomerReport", null);
__decorate([
    (0, common_1.Get)('profit-margin'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Profit reports using cost price (gross profit & margin %) (FR-ANL-007)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getProfitMargin", null);
__decorate([
    (0, common_1.Get)('traffic-sources'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Traffic source & UTM campaign attribution analytics (FR-ANL-009)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "getTrafficSources", null);
__decorate([
    (0, common_1.Get)('export/csv'),
    (0, auth_decorators_js_1.RequirePermissions)('analytics:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Export analytics report to CSV in Africa/Cairo timezone' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], AnalyticsController.prototype, "exportCsv", null);
exports.AnalyticsController = AnalyticsController = __decorate([
    (0, swagger_1.ApiTags)('Analytics & Cairo-Time Reports'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('analytics'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [analytics_service_js_1.AnalyticsService])
], AnalyticsController);
//# sourceMappingURL=analytics.controller.js.map