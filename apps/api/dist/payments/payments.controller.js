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
exports.PaymentsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const types_js_1 = require("../core/types.js");
const payments_service_js_1 = require("./payments.service.js");
let PaymentsController = class PaymentsController {
    payments;
    constructor(payments) {
        this.payments = payments;
    }
    connectPaymob(req, body) {
        return this.payments.connectPaymob(req.storeId, req.user.id, body);
    }
    listPayments(req) {
        return this.payments.listPayments(req.storeId);
    }
    uploadReceipt(req, orderId, body) {
        return this.payments.uploadInstapayReceipt(req.storeId, orderId, body?.receiptUrl ?? '');
    }
    verifyInstapay(req, orderId, body) {
        return this.payments.verifyInstapayPayment(req.storeId, req.user.id, orderId, body.approved, body.notes);
    }
    paymobWebhook(req, body, hmacQuery) {
        const raw = typeof body === 'string' ? body : JSON.stringify(body);
        const sig = hmacQuery ?? (0, types_js_1.getHeader)(req, 'x-paymob-hmac') ?? '';
        return this.payments.handlePaymobWebhook(raw, sig, req.storeId);
    }
    refund(req, orderId, body) {
        return this.payments.refundOrderPayment(req.storeId, req.user.id, orderId, body?.amountPiasters, body?.reason);
    }
};
exports.PaymentsController = PaymentsController;
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('paymob/connect'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Connect merchant Paymob API keys encrypted in KMS Envelope Vault' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "connectPaymob", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)(),
    (0, auth_decorators_js_1.RequirePermissions)('orders:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store payment transactions' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "listPayments", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('instapay/:orderId/receipt'),
    (0, swagger_1.ApiOperation)({ summary: 'Customer uploads InstaPay payment transfer receipt' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "uploadReceipt", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('instapay/:orderId/verify'),
    (0, auth_decorators_js_1.RequirePermissions)('orders:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Merchant confirms or rejects manual InstaPay payment' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "verifyInstapay", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('webhooks/paymob'),
    (0, swagger_1.ApiOperation)({ summary: 'Idempotent HMAC-SHA512 verified Paymob webhook callback' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Query)('hmac')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "paymobWebhook", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('orders/:orderId/refund'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Issue full or partial refund for an order payment' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "refund", null);
exports.PaymentsController = PaymentsController = __decorate([
    (0, swagger_1.ApiTags)('Payments, Paymob & InstaPay'),
    (0, common_1.Controller)('payments'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [payments_service_js_1.PaymentsService])
], PaymentsController);
//# sourceMappingURL=payments.controller.js.map