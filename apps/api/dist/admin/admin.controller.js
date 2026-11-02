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
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const admin_service_js_1 = require("./admin.service.js");
let AdminController = class AdminController {
    admin;
    constructor(admin) {
        this.admin = admin;
    }
    listTenants(search, planCode, status, category, minGmv) {
        return this.admin.listTenants({
            search,
            planCode,
            status,
            category,
            minGmvPiasters: minGmv ? Number(minGmv) : undefined,
        });
    }
    suspend(req, storeId, body) {
        return this.admin.suspendStore(req.admin.id, storeId, body?.reason ?? '');
    }
    reactivate(req, storeId, body) {
        return this.admin.reactivateStore(req.admin.id, storeId, body?.reason ?? '');
    }
    extendTrial(req, storeId, body) {
        return this.admin.extendTrial(req.admin.id, storeId, body.extraDays, body?.reason ?? '');
    }
    changePlan(req, storeId, body) {
        return this.admin.changeStorePlan(req.admin.id, storeId, body.planCode, body?.reason ?? '');
    }
    applyCredits(req, storeId, body) {
        return this.admin.applyStoreCredits(req.admin.id, storeId, body.creditsPiasters, body?.reason ?? '');
    }
    upsertPlan(req, body) {
        return this.admin.upsertPlanConfig(req.admin.id, body.plan, body?.reason ?? '');
    }
    getMetrics() {
        return this.admin.getPlatformMetrics();
    }
    flagContent(body) {
        return this.admin.createModerationFlag(body);
    }
    listFlags(status) {
        return this.admin.listModerationFlags(status);
    }
    resolveFlag(req, flagId, body) {
        return this.admin.resolveModerationFlag(req.admin.id, flagId, body);
    }
    getConfig() {
        return this.admin.getGlobalConfig();
    }
    updateConfig(req, body) {
        return this.admin.updateGlobalConfig(req.admin.id, body.patch, body?.reason ?? '');
    }
    listInvoices(status) {
        return this.admin.listSubscriptionInvoices(status);
    }
    refundInvoice(req, invoiceId, body) {
        return this.admin.refundSubscriptionInvoice(req.admin.id, invoiceId, body?.reason ?? '');
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Get)('tenants'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'support', 'finance', 'compliance'),
    (0, swagger_1.ApiOperation)({ summary: 'List all platform stores/tenants with search & GMV/plan/status filters' }),
    __param(0, (0, common_1.Query)('search')),
    __param(1, (0, common_1.Query)('planCode')),
    __param(2, (0, common_1.Query)('status')),
    __param(3, (0, common_1.Query)('category')),
    __param(4, (0, common_1.Query)('minGmvPiasters')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listTenants", null);
__decorate([
    (0, common_1.Post)('tenants/:storeId/suspend'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'compliance'),
    (0, swagger_1.ApiOperation)({ summary: 'Suspend tenant store with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('storeId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "suspend", null);
__decorate([
    (0, common_1.Post)('tenants/:storeId/reactivate'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'support', 'compliance'),
    (0, swagger_1.ApiOperation)({ summary: 'Reactivate tenant store with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('storeId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "reactivate", null);
__decorate([
    (0, common_1.Post)('tenants/:storeId/extend-trial'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'support'),
    (0, swagger_1.ApiOperation)({ summary: 'Extend store free trial with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('storeId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "extendTrial", null);
__decorate([
    (0, common_1.Post)('tenants/:storeId/change-plan'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'finance'),
    (0, swagger_1.ApiOperation)({ summary: 'Change store subscription plan with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('storeId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "changePlan", null);
__decorate([
    (0, common_1.Post)('tenants/:storeId/credits'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'finance', 'support'),
    (0, swagger_1.ApiOperation)({ summary: 'Apply subscription credits to store with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('storeId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "applyCredits", null);
__decorate([
    (0, common_1.Put)('plans'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin'),
    (0, swagger_1.ApiOperation)({ summary: 'Create or update subscription plan limits & pricing dynamically' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "upsertPlan", null);
__decorate([
    (0, common_1.Get)('metrics'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'finance', 'support'),
    (0, swagger_1.ApiOperation)({ summary: 'Platform-wide MRR, GMV, active stores, trials, churn, and WhatsApp metrics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getMetrics", null);
__decorate([
    (0, common_1.Post)('moderation/flags'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'compliance', 'support'),
    (0, swagger_1.ApiOperation)({ summary: 'Flag store or product for Acceptable-Use Policy moderation review' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "flagContent", null);
__decorate([
    (0, common_1.Get)('moderation/flags'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'compliance'),
    (0, swagger_1.ApiOperation)({ summary: 'List content moderation flags' }),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listFlags", null);
__decorate([
    (0, common_1.Post)('moderation/flags/:flagId/resolve'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'compliance'),
    (0, swagger_1.ApiOperation)({ summary: 'Approve or take down flagged content with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('flagId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "resolveFlag", null);
__decorate([
    (0, common_1.Get)('config'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin'),
    (0, swagger_1.ApiOperation)({ summary: 'Get global platform configuration' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getConfig", null);
__decorate([
    (0, common_1.Put)('config'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin'),
    (0, swagger_1.ApiOperation)({ summary: 'Update global platform configuration with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateConfig", null);
__decorate([
    (0, common_1.Get)('invoices'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'finance'),
    (0, swagger_1.ApiOperation)({ summary: 'List platform subscription payment invoices' }),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "listInvoices", null);
__decorate([
    (0, common_1.Post)('invoices/:invoiceId/refund'),
    (0, auth_decorators_js_1.AdminRoles)('super_admin', 'finance'),
    (0, swagger_1.ApiOperation)({ summary: 'Refund subscription invoice with mandatory audited reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('invoiceId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "refundInvoice", null);
exports.AdminController = AdminController = __decorate([
    (0, swagger_1.ApiTags)('Platform Admin Console'),
    (0, common_1.Controller)('admin'),
    (0, common_1.UseGuards)(guards_js_1.PlatformAdminGuard),
    __metadata("design:paramtypes", [admin_service_js_1.AdminService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map