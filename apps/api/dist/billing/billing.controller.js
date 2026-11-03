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
exports.BillingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const billing_service_js_1 = require("./billing.service.js");
let BillingController = class BillingController {
    billing;
    constructor(billing) {
        this.billing = billing;
    }
    listPlans() {
        return this.billing.listPlans();
    }
    getOverview(req) {
        return this.billing.getSubscriptionOverview(req.storeId);
    }
    changePlan(req, body) {
        return this.billing.changePlan(req.storeId, req.user.id, body);
    }
    getInvoice(req, id) {
        return this.billing.getSubscriptionTaxInvoiceDocument(req.storeId, id);
    }
    submitInvoiceToEta(req, id) {
        return this.billing.submitInvoiceToEta(req.storeId, id);
    }
    applyCoupon(body) {
        return this.billing.applySubscriptionCoupon(body?.code, body?.planPiasters);
    }
    applyReferral(req, body) {
        return this.billing.applyReferralCode(req.storeId, body?.referralCode);
    }
    purchaseAddon(req, body) {
        return this.billing.purchaseAddon(req.storeId, req.user.id, body);
    }
    listAddons(req) {
        return this.billing.listStoreAddons(req.storeId);
    }
};
exports.BillingController = BillingController;
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('plans'),
    (0, swagger_1.ApiOperation)({ summary: 'List available Matjary subscription plans, pricing, and limits' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "listPlans", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('overview'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get store subscription overview, plan usage vs limits, and invoices' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "getOverview", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('change-plan'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Upgrade plan immediately (prorated) or schedule end-of-cycle downgrade' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "changePlan", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('invoices/:id'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Download 14% VAT tax-compliant subscription invoice' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "getInvoice", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('invoices/:id/submit-eta'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Submit subscription invoice to Egyptian Tax Authority (ETA) (FR-SUB-012)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "submitInvoiceToEta", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('coupons/apply'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Apply coupon code to subscription renewal / upgrade (FR-SUB-010)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "applyCoupon", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('referral/apply'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Apply merchant referral code for credit bonus (FR-SUB-010)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "applyReferral", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('addons/purchase'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Purchase subscription add-on (WhatsApp bundles, staff seats, themes) (FR-SUB-011)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "purchaseAddon", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('addons'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'List active subscription add-ons (FR-SUB-011)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], BillingController.prototype, "listAddons", null);
exports.BillingController = BillingController = __decorate([
    (0, swagger_1.ApiTags)('Subscriptions & Billing'),
    (0, common_1.Controller)('billing'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [billing_service_js_1.BillingService])
], BillingController);
//# sourceMappingURL=billing.controller.js.map