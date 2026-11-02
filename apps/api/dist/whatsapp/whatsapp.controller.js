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
exports.WhatsappController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const types_js_1 = require("../core/types.js");
const whatsapp_service_js_1 = require("./whatsapp.service.js");
let WhatsappController = class WhatsappController {
    whatsapp;
    constructor(whatsapp) {
        this.whatsapp = whatsapp;
    }
    connect(req, body) {
        return this.whatsapp.connectEmbeddedSignup(req.storeId, req.user.id, body);
    }
    getConnection(req) {
        return {
            connection: this.whatsapp.getConnection(req.storeId) ?? null,
            quota: this.whatsapp.getQuotaUsage(req.storeId),
        };
    }
    updateSettings(req, body) {
        return this.whatsapp.updateEventToggles(req.storeId, req.user.id, body);
    }
    listTemplates(req) {
        return this.whatsapp.listTemplates(req.storeId);
    }
    submitTemplate(req, body) {
        return this.whatsapp.submitCustomTemplate(req.storeId, req.user.id, body);
    }
    sendMarketing(req, body) {
        return this.whatsapp.sendMarketingMessage(req.storeId, req.user.id, body);
    }
    listMessages(req, orderId) {
        return this.whatsapp.listMessages(req.storeId, orderId);
    }
    getQuota(req) {
        return this.whatsapp.getQuotaUsage(req.storeId);
    }
    ingestWebhook(req, body) {
        const raw = typeof body === 'string' ? body : JSON.stringify(body);
        const sig = (0, types_js_1.getHeader)(req, 'x-hub-signature-256') ?? '';
        return this.whatsapp.handleMetaWebhook(raw, sig);
    }
    sweepTimeouts(req) {
        return this.whatsapp.sweepUnconfirmedCodOrders(Date.now(), req.storeId);
    }
};
exports.WhatsappController = WhatsappController;
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('connect'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Connect WABA via Meta Embedded Signup & provision AR/EN template library' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "connect", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('connection'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get WABA connection status and quota usage' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "getConnection", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Put)('settings'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update per-event notification toggles & COD confirmation timeout' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "updateSettings", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('templates'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List Meta-compliant AR/EN WhatsApp templates and approval status' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "listTemplates", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('templates'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Submit custom utility or marketing WhatsApp template for Meta approval' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "submitTemplate", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('marketing/send'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Send marketing WhatsApp message (enforcing PDPL opt-in & STOP/إيقاف opt-out)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "sendMarketing", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('messages'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List store WhatsApp message log & delivery statuses' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "listMessages", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('quota'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get monthly WhatsApp message metering & overage cost' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "getQuota", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('webhooks/meta'),
    (0, swagger_1.ApiOperation)({ summary: 'Ingest X-Hub-Signature-256 verified Meta WhatsApp webhook' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "ingestWebhook", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('cod/sweep-timeouts'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Flag unanswered COD WhatsApp confirmation orders past timeout' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "sweepTimeouts", null);
exports.WhatsappController = WhatsappController = __decorate([
    (0, swagger_1.ApiTags)('WhatsApp Cloud API & COD Automation'),
    (0, common_1.Controller)('whatsapp'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [whatsapp_service_js_1.WhatsappService])
], WhatsappController);
//# sourceMappingURL=whatsapp.controller.js.map