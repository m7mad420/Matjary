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
exports.CustomersController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const customers_service_js_1 = require("./customers.service.js");
let CustomersController = class CustomersController {
    customers;
    constructor(customers) {
        this.customers = customers;
    }
    listCustomers(req, search, tag, segment) {
        return this.customers.listCustomers(req.storeId, { search, tag, segment });
    }
    importCsv(req, body) {
        return this.customers.importCustomersCsv(req.storeId, req.user.id, body.csv, {
            consentAttested: body.consentAttested,
        });
    }
    exportCsv(req) {
        return { csv: this.customers.exportCustomersCsv(req.storeId) };
    }
    getProfile(req, id) {
        return this.customers.getCustomerProfile(req.storeId, id);
    }
    updateCustomer(req, id, body) {
        return this.customers.updateCustomer(req.storeId, req.user.id, id, body);
    }
    setBlocklist(req, body) {
        return this.customers.setPhoneCodBlocklist(req.storeId, req.user.id, body.phone, body.blocked);
    }
    processDsr(req, body) {
        return this.customers.handleDataSubjectRequest(req.storeId, req.user.id, body);
    }
    requestOtp(req, body) {
        return this.customers.requestCustomerOtp(req.storeId, body.phone);
    }
    verifyOtp(req, body) {
        return this.customers.verifyCustomerOtp(req.storeId, body.phone, body.code);
    }
    addWishlist(req, id, productId) {
        return this.customers.addToWishlist(req.storeId, id, productId);
    }
    removeWishlist(req, id, productId) {
        return this.customers.removeFromWishlist(req.storeId, id, productId);
    }
    getWishlist(req, id) {
        return { wishlist: this.customers.getWishlist(req.storeId, id) };
    }
    addAddress(req, id, body) {
        return this.customers.addSavedAddress(req.storeId, id, body.address);
    }
    listAddresses(req, id) {
        return this.customers.listSavedAddresses(req.storeId, id);
    }
};
exports.CustomersController = CustomersController;
__decorate([
    (0, common_1.Get)(),
    (0, auth_decorators_js_1.RequirePermissions)('customers:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Search, filter, and segment store customers' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('search')),
    __param(2, (0, common_1.Query)('tag')),
    __param(3, (0, common_1.Query)('segment')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "listCustomers", null);
__decorate([
    (0, common_1.Post)('import/csv'),
    (0, auth_decorators_js_1.RequirePermissions)('customers:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Import customers from CSV with explicit consent attestation (FR-CRM-006)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "importCsv", null);
__decorate([
    (0, common_1.Get)('export/csv'),
    (0, auth_decorators_js_1.RequirePermissions)('customers:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Export customers to CSV' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "exportCsv", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, auth_decorators_js_1.RequirePermissions)('customers:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get full customer profile, stats, consent, and order history' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "getProfile", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, auth_decorators_js_1.RequirePermissions)('customers:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update customer notes, tags, or consent' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "updateCustomer", null);
__decorate([
    (0, common_1.Post)('blocklist'),
    (0, auth_decorators_js_1.RequirePermissions)('customers:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Block or unblock an Egyptian phone number from COD checkout' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "setBlocklist", null);
__decorate([
    (0, common_1.Post)('pdpl/dsr'),
    (0, auth_decorators_js_1.RequirePermissions)('customers:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Process Egypt PDPL Law 151/2020 Data Subject Request (access, rectification, erasure)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "processDsr", null);
__decorate([
    (0, common_1.Post)('auth/otp/request'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Request customer mobile OTP for storefront passwordless login (FR-STF-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "requestOtp", null);
__decorate([
    (0, common_1.Post)('auth/otp/verify'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Verify customer mobile OTP and get session token (FR-STF-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "verifyOtp", null);
__decorate([
    (0, common_1.Post)(':id/wishlist/:productId'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Add product to customer wishlist (FR-STF-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Param)('productId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "addWishlist", null);
__decorate([
    (0, common_1.Delete)(':id/wishlist/:productId'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Remove product from customer wishlist (FR-STF-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Param)('productId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "removeWishlist", null);
__decorate([
    (0, common_1.Get)(':id/wishlist'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get customer wishlist product IDs (FR-STF-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "getWishlist", null);
__decorate([
    (0, common_1.Post)(':id/addresses'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Add saved customer shipping address (FR-STF-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "addAddress", null);
__decorate([
    (0, common_1.Get)(':id/addresses'),
    (0, auth_decorators_js_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'List customer saved shipping addresses (FR-STF-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], CustomersController.prototype, "listAddresses", null);
exports.CustomersController = CustomersController = __decorate([
    (0, swagger_1.ApiTags)('Customer Management (CRM & PDPL)'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('customers'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [customers_service_js_1.CustomersService])
], CustomersController);
//# sourceMappingURL=customers.controller.js.map