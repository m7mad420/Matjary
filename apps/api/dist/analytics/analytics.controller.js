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