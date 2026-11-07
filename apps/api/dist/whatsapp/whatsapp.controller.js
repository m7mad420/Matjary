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
    verifyMetaWebhook(mode, verifyToken, challenge, res) {
        const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'matjary-wa-verify-token';
        if (mode === 'subscribe' && verifyToken === expectedToken && challenge) {
            res.status(200).type('text/plain').send(challenge);
            return;
        }
        throw new common_1.ForbiddenException('Invalid Meta WhatsApp webhook verification token');
    }
    ingestWebhook(req, body) {
        const raw = req.rawBody && req.rawBody.length > 0
            ? req.rawBody.toString('utf8')
            : typeof body === 'string'
                ? body
                : JSON.stringify(body);
        const sig = (0, types_js_1.getHeader)(req, 'x-hub-signature-256') ?? '';
        return this.whatsapp.handleMetaWebhook(raw, sig);
    }
    sweepTimeouts(req) {
        return this.whatsapp.sweepUnconfirmedCodOrders(Date.now(), req.storeId);
    }
    // ============================================================================
    // Phase 2 — Growth Release: Shared Team Inbox & Alerts (FR-WAP-009, 017)
    // ============================================================================
    listConversations(req, status, assignedStaffId) {
        return this.whatsapp.listConversations(req.storeId, { status, assignedStaffId });
    }
    getConversation(req, id) {
        return this.whatsapp.getConversationDetails(req.storeId, id);
    }
    replyConversation(req, id, body) {
        return this.whatsapp.sendTeamInboxReply(req.storeId, id, body.text, req.user ? { id: req.user.id, name: req.user.name } : undefined, body.mediaUrl);
    }
    assignConversation(req, id, body) {
        return this.whatsapp.assignConversation(req.storeId, id, body.staffId, body.staffName);
    }
    updateStatus(req, id, body) {
        return this.whatsapp.updateConversationStatus(req.storeId, id, body.status);
    }
    getQuickReplies(req) {
        return this.whatsapp.getQuickReplies(req.storeId);
    }
    testAlert(req, body) {
        return this.whatsapp.notifyMerchantAlert(req.storeId, body.alertType, body);
    }
    createCampaign(req, body) {
        return this.whatsapp.createBroadcastCampaign(req.storeId, req.user.id, body);
    }
    executeCampaign(req, id) {
        return this.whatsapp.executeBroadcastCampaign(req.storeId, id);
    }
    listCampaigns(req) {
        return this.whatsapp.listBroadcastCampaigns(req.storeId);
    }
    async checkoutOrder(req, body) {
        return await this.whatsapp.createWhatsAppCheckoutOrder(req.storeId, body);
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
    (0, common_1.Get)(['webhooks/meta', 'webhook']),
    (0, swagger_1.ApiOperation)({ summary: 'Meta WhatsApp Cloud API hub.challenge webhook verification handshake' }),
    __param(0, (0, common_1.Query)('hub.mode')),
    __param(1, (0, common_1.Query)('hub.verify_token')),
    __param(2, (0, common_1.Query)('hub.challenge')),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "verifyMetaWebhook", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)(['webhooks/meta', 'webhook']),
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
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('inbox/conversations'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List customer WhatsApp conversations in Shared Team Inbox (FR-WAP-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('assignedStaffId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "listConversations", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('inbox/conversations/:id'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get WhatsApp conversation thread and customer order history (FR-WAP-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "getConversation", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('inbox/conversations/:id/reply'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Send staff reply to customer on WhatsApp from Shared Inbox (FR-WAP-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "replyConversation", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('inbox/conversations/:id/assign'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Assign conversation to a store staff member (FR-WAP-009)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "assignConversation", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('inbox/conversations/:id/status'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:edit'),
    (0, swagger_1.ApiOperation)({ summary: 'Update conversation status (open, pending, resolved)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "updateStatus", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('quick-replies'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'Get store WhatsApp quick-reply templates' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "getQuickReplies", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('alerts/test'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Send test merchant notification alert to own WhatsApp (FR-WAP-017)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "testAlert", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('campaigns'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Create targeted WhatsApp broadcast campaign for customer segment (FR-WAP-011)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "createCampaign", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Post)('campaigns/:id/execute'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:create'),
    (0, swagger_1.ApiOperation)({ summary: 'Execute WhatsApp broadcast campaign immediately (FR-WAP-011)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "executeCampaign", null);
__decorate([
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Get)('campaigns'),
    (0, auth_decorators_js_1.RequirePermissions)('whatsapp:view'),
    (0, swagger_1.ApiOperation)({ summary: 'List WhatsApp broadcast campaigns with delivered, read & click metrics' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], WhatsappController.prototype, "listCampaigns", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('checkout-order'),
    (0, swagger_1.ApiOperation)({ summary: 'Place order via WhatsApp Checkout Mode and generate chat deep link (FR-WAP-003)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], WhatsappController.prototype, "checkoutOrder", null);
exports.WhatsappController = WhatsappController = __decorate([
    (0, swagger_1.ApiTags)('WhatsApp Cloud API & COD Automation'),
    (0, common_1.Controller)('whatsapp'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [whatsapp_service_js_1.WhatsappService])
], WhatsappController);
//# sourceMappingURL=whatsapp.controller.js.map