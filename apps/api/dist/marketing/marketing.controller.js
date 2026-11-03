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
exports.MarketingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const marketing_service_js_1 = require("./marketing.service.js");
let MarketingController = class MarketingController {
    marketing;
    constructor(marketing) {
        this.marketing = marketing;
    }
    listDiscounts(req) {
        return this.marketing.listDiscountCodes(req.storeId);
    }
    createDiscount(req, body) {
        return this.marketing.createDiscountCode(req.storeId, req.user.id, body);
    }
    toggleDiscount(req, id, body) {
        return this.marketing.toggleDiscountCode(req.storeId, req.user.id, id, body.active);
    }
    updatePixels(req, body) {
        return this.marketing.updatePixelsConfig(req.storeId, req.user.id, body);
    }
    ingestCapiEvent(req, body) {
        return this.marketing.enqueueMetaCapiEvent(req.storeId, body.eventName, body);
    }
    getSettings(req) {
        return this.marketing.getStoreSettings(req.storeId);
    }
    updateSettings(req, body) {
        return this.marketing.updateStoreSettings(req.storeId, req.user.id, body);
    }
    updateTax(req, body) {
        return this.marketing.updateTaxSettings(req.storeId, req.user.id, body);
    }
    exportStoreData(req) {
        return this.marketing.exportFullStoreData(req.storeId, req.user.id);
    }
    // ============================================================================
    // Phase 2 — Growth Release: Abandoned Cart Recovery (FR-MKT-003, FR-WAP-010)
    // ============================================================================
    trackAbandoned(req, body) {
        return this.marketing.recordAbandonedCheckout(req.storeId, body);
    }
    listAbandoned(req, status) {
        return this.marketing.listAbandonedCheckouts(req.storeId, status);
    }
    recoverAbandoned(req, id, body) {
        return this.marketing.triggerAbandonedCartRecovery(req.storeId, id, body?.channel ?? 'whatsapp', body?.discountCode);
    }
};
exports.MarketingController = MarketingController;
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('discounts'),
    (0, auth_decorators_js_1.RequirePermissions)('marketing:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store discount codes' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "listDiscounts", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('discounts'),
    (0, auth_decorators_js_1.RequirePermissions)('marketing:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create percentage, fixed_amount, or free_shipping discount code' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "createDiscount", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('discounts/:id/toggle'),
    (0, auth_decorators_js_1.RequirePermissions)('marketing:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Enable or disable discount code' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "toggleDiscount", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('pixels'),
    (0, auth_decorators_js_1.RequirePermissions)('marketing:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Configure Meta Pixel + CAPI, GA4, Google Ads, TikTok, and Snapchat pixels' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "updatePixels", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('pixels/capi-event'),
    (0, swagger_1.ApiOperation)({ summary: 'Ingest server-side Meta Conversions API e-commerce event' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "ingestCapiEvent", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('settings'),
    (0, auth_decorators_js_1.RequirePermissions)('settings:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get store profile, payment rules, and 14% VAT tax settings' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "getSettings", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('settings'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update store profile, COD rules, and payment toggles' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "updateSettings", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('settings/tax'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update Egyptian 14% VAT inclusive/exclusive settings' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "updateTax", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('settings/export'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Export all store data in open JSON format (FR-SET-007)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "exportStoreData", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('abandoned/track'),
    (0, swagger_1.ApiOperation)({ summary: 'Track abandoned checkout session (FR-MKT-003)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "trackAbandoned", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('abandoned'),
    (0, auth_decorators_js_1.RequirePermissions)('marketing:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List abandoned checkout sessions' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "listAbandoned", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('abandoned/:id/recover'),
    (0, auth_decorators_js_1.RequirePermissions)('marketing:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Trigger automated abandoned cart recovery via WhatsApp or Email (FR-WAP-010)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], MarketingController.prototype, "recoverAbandoned", null);
exports.MarketingController = MarketingController = __decorate([
    (0, swagger_1.ApiTags)('Marketing, Pixels & Store Settings'),
    (0, common_1.Controller)('marketing'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [marketing_service_js_1.MarketingService])
], MarketingController);
//# sourceMappingURL=marketing.controller.js.map