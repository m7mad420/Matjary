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
        return this.payments.connectPaymob(req.storeId, req.user.id, {
            apiKey: body.apiKey,
            integrationIdCard: body.integrationIdCard ?? 'default',
            integrationIdWallet: body.integrationIdWallet,
            hmacSecret: body.hmacSecret ?? 'secret_hmac_default',
            iframeId: body.iframeId,
        });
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
        const raw = req.rawBody && req.rawBody.length > 0
            ? req.rawBody.toString('utf8')
            : typeof body === 'string'
                ? body
                : JSON.stringify(body);
        const sig = hmacQuery ?? (0, types_js_1.getHeader)(req, 'x-payment-hmac') ?? (0, types_js_1.getHeader)(req, 'x-paymob-hmac') ?? '';
        return this.payments.handlePaymobWebhook(raw, sig, req.storeId);
    }
    refund(req, orderId, body) {
        return this.payments.refundOrderPayment(req.storeId, req.user.id, orderId, body?.amountPiasters, body?.reason);
    }
    // ============================================================================
    // Phase 2 — Growth Release Endpoints
    // ============================================================================
    connectKashier(req, body) {
        return this.payments.connectKashier(req.storeId, req.user.id, body);
    }
    fawryReference(req, orderId, body) {
        return this.payments.createFawryReference(req.storeId, orderId, body?.expiryHours);
    }
    bnplTenure(amount, provider) {
        return this.payments.calculateBnplTenure(parseInt(amount || '0', 10), provider);
    }
    bnplCheckout(req, orderId, body) {
        return this.payments.checkoutBnpl(req.storeId, orderId, body);
    }
    codDepositCalc(req, amount) {
        return this.payments.calculateCodPartialDeposit(req.storeId, parseInt(amount || '0', 10));
    }
    requestCodOtp(req, body) {
        return this.payments.requestCodCheckoutOtp(req.storeId, body.phone);
    }
    verifyCodOtp(req, body) {
        const valid = this.payments.verifyCodCheckoutOtp(req.storeId, body.phone, body.code);
        return { valid };
    }
};
exports.PaymentsController = PaymentsController;
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)(['gateway/connect', 'paymob/connect']),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Connect merchant payment gateway API keys encrypted in KMS Envelope Vault' }),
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
    (0, common_1.Post)(['webhooks/gateway', 'webhook/gateway', 'webhooks/paymob', 'webhook/paymob']),
    (0, swagger_1.ApiOperation)({ summary: 'Idempotent HMAC-SHA512 verified payment gateway webhook callback' }),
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
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('kashier/connect'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Connect merchant Kashier gateway credentials (FR-PAY-005 ext)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "connectKashier", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('fawry/:orderId/reference'),
    (0, swagger_1.ApiOperation)({ summary: 'Generate Fawry pay-at-outlet reference code with expiry (FR-PAY-007)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "fawryReference", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('bnpl/tenure'),
    (0, swagger_1.ApiOperation)({ summary: 'Calculate BNPL installment options (valU, Sympl, Souhoola) (FR-PAY-009)' }),
    __param(0, (0, common_1.Query)('amount')),
    __param(1, (0, common_1.Query)('provider')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "bnplTenure", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('bnpl/:orderId/checkout'),
    (0, swagger_1.ApiOperation)({ summary: 'Complete BNPL installment checkout (FR-PAY-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "bnplCheckout", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('cod/deposit-calc'),
    (0, swagger_1.ApiOperation)({ summary: 'Calculate COD partial deposit requirements (FR-PAY-013)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('amount')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "codDepositCalc", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('cod/otp/request'),
    (0, swagger_1.ApiOperation)({ summary: 'Request 4-digit OTP for COD checkout verification (FR-PAY-016)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "requestCodOtp", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('cod/otp/verify'),
    (0, swagger_1.ApiOperation)({ summary: 'Verify COD checkout OTP (FR-PAY-016)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "verifyCodOtp", null);
exports.PaymentsController = PaymentsController = __decorate([
    (0, swagger_1.ApiTags)('Payments, Paymob & InstaPay'),
    (0, common_1.Controller)('payments'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [payments_service_js_1.PaymentsService])
], PaymentsController);
//# sourceMappingURL=payments.controller.js.map