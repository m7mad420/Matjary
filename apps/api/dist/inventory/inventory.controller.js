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
exports.InventoryController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const inventory_service_js_1 = require("./inventory.service.js");
let InventoryController = class InventoryController {
    inventory;
    constructor(inventory) {
        this.inventory = inventory;
    }
    updateTracking(req, variantId, body) {
        return this.inventory.updateVariantTracking(req.storeId, req.user.id, variantId, body);
    }
    adjustStock(req, body) {
        return this.inventory.adjustStockManual(req.storeId, req.user.id, body);
    }
    getMovements(req, variantId) {
        return this.inventory.getMovementHistory(req.storeId, variantId);
    }
    getLowStock(req) {
        return this.inventory.getLowStockVariants(req.storeId);
    }
    bulkInline(req, body) {
        return this.inventory.bulkUpdateStockInline(req.storeId, req.user.id, body?.updates ?? []);
    }
    importStockCsv(req, body) {
        return this.inventory.importStockCsv(req.storeId, req.user.id, body?.csv ?? '');
    }
    getValuation(req) {
        return this.inventory.getValuationReport(req.storeId);
    }
    releaseExpired(req) {
        return this.inventory.releaseExpiredReservations(Date.now(), req.storeId);
    }
    registerBackInStock(req, body) {
        return this.inventory.registerBackInStockAlert(req.storeId, body);
    }
    listBackInStock(req, status) {
        return this.inventory.listBackInStockAlerts(req.storeId, status);
    }
    lookupBarcode(req, barcode) {
        return this.inventory.lookupByBarcode(req.storeId, barcode);
    }
};
exports.InventoryController = InventoryController;
__decorate([
    (0, common_1.Put)('variants/:variantId/tracking'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Toggle inventory tracking, backorder policy, and low-stock threshold' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('variantId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "updateTracking", null);
__decorate([
    (0, common_1.Post)('adjust'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Manual stock adjustment with mandatory reason' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "adjustStock", null);
__decorate([
    (0, common_1.Get)('movements'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Immutable stock-movement history' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('variantId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "getMovements", null);
__decorate([
    (0, common_1.Get)('low-stock'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List variants below low-stock threshold' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "getLowStock", null);
__decorate([
    (0, common_1.Post)('bulk-inline'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Bulk inline stock quantity update' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "bulkInline", null);
__decorate([
    (0, common_1.Post)('csv/import'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Bulk CSV stock update' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "importStockCsv", null);
__decorate([
    (0, common_1.Get)('valuation'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Inventory cost & retail valuation report' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "getValuation", null);
__decorate([
    (0, common_1.Post)('reservations/release-expired'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Sweep and release expired 30-min unpaid online payment stock reservations' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "releaseExpired", null);
__decorate([
    (0, common_1.Post)('back-in-stock'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Register customer back-in-stock notification alert (FR-INV-011)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "registerBackInStock", null);
__decorate([
    (0, common_1.Get)('back-in-stock'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List customer back-in-stock alerts' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "listBackInStock", null);
__decorate([
    (0, common_1.Get)('lookup-barcode'),
    (0, auth_decorators_js_1.RequirePermissions)('inventory:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Lookup variant by barcode / SKU for barcode scanners (HW-002)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('barcode')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "lookupBarcode", null);
exports.InventoryController = InventoryController = __decorate([
    (0, swagger_1.ApiTags)('Inventory Management'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('inventory'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [inventory_service_js_1.InventoryService])
], InventoryController);
//# sourceMappingURL=inventory.controller.js.map