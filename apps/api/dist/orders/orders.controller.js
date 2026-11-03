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
exports.OrdersController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const types_js_1 = require("../core/types.js");
const orders_service_js_1 = require("./orders.service.js");
let OrdersController = class OrdersController {
    orders;
    constructor(orders) {
        this.orders = orders;
    }
    calculateCheckout(req, body) {
        return this.orders.calculateCheckoutSummary(req.storeId, body);
    }
    placeCheckout(req, body) {
        const ip = (0, types_js_1.getHeader)(req, 'x-forwarded-for') ?? req.ip;
        return this.orders.placeCheckoutOrder(req.storeId, body, ip);
    }
    trackPublic(req, orderNumber, phone) {
        return this.orders.trackOrderPublic(req.storeId, orderNumber, phone);
    }
    listOrders(req, search, status, paymentMethod, governorateId, source, dateFrom, dateTo, unconfirmedOnly) {
        return this.orders.listOrders(req.storeId, {
            search,
            status,
            paymentMethod,
            governorateId,
            source,
            dateFrom,
            dateTo,
            unconfirmedOnly: unconfirmedOnly === 'true',
        });
    }
    createManual(req, body) {
        return this.orders.createManualOrder(req.storeId, req.user.id, body);
    }
    bulkAction(req, body) {
        return this.orders.bulkOrderAction(req.storeId, req.user.id, body);
    }
    exportCsv(req, columns) {
        const selected = columns ? columns.split(',').map((c) => c.trim()).filter(Boolean) : undefined;
        return { csv: this.orders.exportOrdersCsv(req.storeId, selected) };
    }
    getDetail(req, id) {
        return this.orders.getOrderDetail(req.storeId, id);
    }
    transitionStatus(req, id, body) {
        return this.orders.transitionOrderStatus(req.storeId, req.user.id, id, body.toStatus, body.notes);
    }
    editPreShipment(req, id, body) {
        return this.orders.editOrderPreShipment(req.storeId, req.user.id, id, body);
    }
    cancelOrder(req, id, body) {
        return this.orders.cancelOrder(req.storeId, req.user.id, id, body?.reason ?? '');
    }
    addNote(req, id, body) {
        return this.orders.addInternalNote(req.storeId, req.user.id, id, body.note);
    }
    getInvoice(req, id, format, locale) {
        return this.orders.generatePrintableInvoice(req.storeId, id, format ?? 'a4', locale);
    }
    // ============================================================================
    // Phase 2 — Growth Release Endpoints (FR-ORD-010, 012, 013, 015, 016)
    // ============================================================================
    requestReturn(req, id, body) {
        return this.orders.requestReturn(req.storeId, id, body);
    }
    resolveReturn(req, returnId, body) {
        return this.orders.resolveReturn(req.storeId, returnId, req.user.id, body.action, body.notes);
    }
    listReturns(req, status) {
        return this.orders.listReturns(req.storeId, status);
    }
    updateCodStatus(req, id, body) {
        return this.orders.updateCodCollectionStatus(req.storeId, id, body.status, body.notes);
    }
    createSettlement(req, body) {
        return this.orders.createCodSettlementBatch(req.storeId, body.carrier, body.orderIds, body.courierFeesPiasters, body.bankAccountOrWallet);
    }
    listSettlements(req) {
        return this.orders.listCodSettlements(req.storeId);
    }
    updateTags(req, id, body) {
        return this.orders.updateOrderTags(req.storeId, id, body.tags ?? []);
    }
    assignStaff(req, id, body) {
        return this.orders.assignOrderStaff(req.storeId, id, body.staffId, body.staffName);
    }
    cancelFromTracking(req, body) {
        return this.orders.requestCustomerCancellation(req.storeId, body.orderId, body.phone, body.reason);
    }
};
exports.OrdersController = OrdersController;
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('checkout/calculate'),
    (0, swagger_1.ApiOperation)({ summary: 'Calculate itemized checkout summary in integer piasters' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "calculateCheckout", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('checkout'),
    (0, swagger_1.ApiOperation)({ summary: 'Place single-page guest checkout order atomically' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "placeCheckout", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public/track'),
    (0, swagger_1.ApiOperation)({ summary: 'Public guest order tracking by orderNumber + mobile phone' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('orderNumber')),
    __param(2, (0, common_1.Query)('phone')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "trackPublic", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)(),
    (0, auth_decorators_js_1.RequirePermissions)('orders:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store orders with search and multi-field filters' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('search')),
    __param(2, (0, common_1.Query)('status')),
    __param(3, (0, common_1.Query)('paymentMethod')),
    __param(4, (0, common_1.Query)('governorateId')),
    __param(5, (0, common_1.Query)('source')),
    __param(6, (0, common_1.Query)('dateFrom')),
    __param(7, (0, common_1.Query)('dateTo')),
    __param(8, (0, common_1.Query)('unconfirmedOnly')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "listOrders", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('manual'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create manual order from dashboard (WhatsApp, Instagram, phone)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "createManual", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('bulk'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Execute bulk order actions (confirm, change_status, ship, print)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "bulkAction", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('export/csv'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Export store orders to CSV' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('columns')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "exportCsv", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)(':id'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get full order details, timeline, shipments, and WhatsApp quick contact' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "getDetail", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(':id/status'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Transition order status through validated state machine' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "transitionStatus", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)(':id'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Edit order pre-shipment with automatic recalculation & inventory adjustment' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "editPreShipment", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(':id/cancel'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Cancel order with mandatory reason, restocking items & refunding paid orders' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "cancelOrder", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(':id/notes'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Append internal staff note to order timeline' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "addNote", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)(':id/invoice'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate printable A4 or 80mm thermal invoice HTML & JSON' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Query)('format')),
    __param(3, (0, common_1.Query)('locale')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "getInvoice", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(':id/returns/request'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Submit return or exchange request for order items (FR-ORD-010)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "requestReturn", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(':id/returns/:returnId/resolve'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Resolve return request: approve, reject, or receive and restock (FR-ORD-010)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('returnId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "resolveReturn", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('returns/list'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store return and exchange requests (FR-ORD-010)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "listReturns", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(':id/cod/status'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update COD courier collection and settlement status (FR-ORD-012)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "updateCodStatus", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('cod/settlements'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Create COD payout settlement batch (FR-ORD-012)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "createSettlement", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('cod/settlements'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List COD courier settlement batches (FR-ORD-012)' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "listSettlements", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)(':id/tags'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update customizable order tags (FR-ORD-015)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "updateTags", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(':id/assign'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Assign order to a staff member (FR-ORD-015)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "assignStaff", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('public/cancel'),
    (0, swagger_1.ApiOperation)({ summary: 'Customer cancellation request directly from order tracking page (FR-ORD-016)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], OrdersController.prototype, "cancelFromTracking", null);
exports.OrdersController = OrdersController = __decorate([
    (0, swagger_1.ApiTags)('Checkout & Order Management'),
    (0, common_1.Controller)('orders'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [orders_service_js_1.OrdersService])
], OrdersController);
//# sourceMappingURL=orders.controller.js.map