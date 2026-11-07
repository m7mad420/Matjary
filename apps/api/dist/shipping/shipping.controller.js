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
exports.ShippingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const shipping_service_js_1 = require("./shipping.service.js");
let ShippingController = class ShippingController {
    shipping;
    constructor(shipping) {
        this.shipping = shipping;
    }
    listGovernorates() {
        return this.shipping.listGovernorates();
    }
    listZones(req) {
        return this.shipping.listZones(req.storeId);
    }
    createZone(req, body) {
        return this.shipping.createZone(req.storeId, req.user.id, body);
    }
    deleteZone(req, id) {
        return this.shipping.deleteZone(req.storeId, req.user.id, id);
    }
    quote(req, body) {
        return this.shipping.calculateShippingQuote(req.storeId, body);
    }
    connectBosta(req, body) {
        return this.shipping.connectCourier(req.storeId, req.user.id, body.apiKey, 'bosta');
    }
    createShipment(req, body) {
        return this.shipping.createShipment(req.storeId, req.user.id, body.orderId, { notes: body.notes });
    }
    createBulk(req, body) {
        return this.shipping.createBulkShipments(req.storeId, req.user.id, body?.orderIds ?? []);
    }
    listShipments(req) {
        return this.shipping.listShipments(req.storeId);
    }
    retryQueued(req) {
        return this.shipping.retryQueuedShipments(req.storeId);
    }
    connectCourier(req, carrier, body) {
        return this.shipping.connectCourier(req.storeId, req.user.id, body.apiKey, carrier);
    }
    schedulePickup(req, body) {
        return this.shipping.schedulePickupRequest(req.storeId, req.user.id, body);
    }
    listPickups(req) {
        return this.shipping.listPickupRequests(req.storeId);
    }
    fulfillPartial(req, body) {
        return this.shipping.fulfillOrderPartial(req.storeId, req.user.id, body.orderId, body);
    }
    bostaWebhook(body) {
        // Normalize native Bosta webhook ({ trackingNumber, state: { value, code }, timeStamp }) or internal payload
        const awbNumber = String(body.awbNumber ?? body.trackingNumber ?? body._id ?? '');
        let status = body.status;
        if (!status && body.state) {
            const stateVal = String(body.state?.value ?? body.state ?? '').toLowerCase();
            if (stateVal.includes('delivered'))
                status = 'delivered';
            else if (stateVal.includes('out') || stateVal.includes('hub'))
                status = 'out_for_delivery';
            else if (stateVal.includes('return'))
                status = 'returned';
            else if (stateVal.includes('exception') || stateVal.includes('fail'))
                status = 'failed_attempt';
            else if (stateVal.includes('pickup') || stateVal.includes('received'))
                status = 'picked_up';
            else
                status = 'in_transit';
        }
        return this.shipping.handleCourierWebhook({
            awbNumber,
            status: status || 'in_transit',
            descriptionAr: body.descriptionAr,
            timestamp: body.timestamp ?? body.timeStamp,
        });
    }
};
exports.ShippingController = ShippingController;
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('governorates'),
    (0, swagger_1.ApiOperation)({ summary: 'List all 27 Egyptian governorates and cities in Arabic & English' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "listGovernorates", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('zones'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store shipping zones' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "listZones", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('zones'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create shipping zone with governorate, weight, and free-shipping rules' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "createZone", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Delete)('zones/:id'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete shipping zone' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "deleteZone", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('quote'),
    (0, swagger_1.ApiOperation)({ summary: 'Calculate checkout shipping quote for governorate & city' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "quote", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('couriers/bosta/connect'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Connect merchant Bosta API key encrypted in KMS Envelope Vault' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "connectBosta", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('shipments'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create Bosta shipment & AWB label (with graceful outage retry queue)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "createShipment", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('shipments/bulk'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Bulk create Bosta shipments and retrieve printable AWB PDF labels' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "createBulk", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('shipments'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store shipments and AWB tracking records' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "listShipments", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('shipments/retry-queued'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Retry queued shipments after courier outage recovery' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "retryQueued", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('couriers/:carrier/connect'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Connect merchant Courier (Bosta, Mylerz, Aramex, J&T Express) API key encrypted in KMS Envelope Vault' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('carrier')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "connectCourier", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('pickups'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Schedule courier pickup request for ready-to-ship packages (FR-SHP-010)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "schedulePickup", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('pickups'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List scheduled courier pickup requests' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "listPickups", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('shipments/partial'),
    (0, auth_decorators_js_1.RequirePermissions)('shipping:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Partially fulfill order items and generate shipment (FR-SHP-012)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "fulfillPartial", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)(['webhooks/bosta', 'webhook/bosta']),
    (0, swagger_1.ApiOperation)({ summary: 'Ingest Bosta courier tracking webhook (native Bosta v2 & normalized payloads)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ShippingController.prototype, "bostaWebhook", null);
exports.ShippingController = ShippingController = __decorate([
    (0, swagger_1.ApiTags)('Shipping Zones & Bosta Courier'),
    (0, common_1.Controller)('shipping'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [shipping_service_js_1.ShippingService])
], ShippingController);
//# sourceMappingURL=shipping.controller.js.map