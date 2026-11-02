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
exports.FeedbackController = void 0;
const common_1 = require("@nestjs/common");
const feedback_service_js_1 = require("./feedback.service.js");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
let FeedbackController = class FeedbackController {
    feedbackService;
    constructor(feedbackService) {
        this.feedbackService = feedbackService;
    }
    submitFeedback(req, body) {
        const storeId = req.storeId;
        const userId = req.session?.userId;
        return this.feedbackService.submitFeedback(storeId, userId, body);
    }
    listFeedback(category, status, storeId) {
        return this.feedbackService.listFeedback({ category, status, storeId });
    }
    triageFeedback(id, body) {
        return this.feedbackService.triageFeedback(id, body);
    }
    recordTelemetry(req, body) {
        return this.feedbackService.recordTelemetry(req.storeId, body);
    }
    getScorecard() {
        return this.feedbackService.getBetaExitScorecard();
    }
    getCohort() {
        return this.feedbackService.getBetaCohort();
    }
    convertCohortToLaunch() {
        return this.feedbackService.convertBetaCohortToLaunch();
    }
    setPublicSignup(enabled) {
        return this.feedbackService.setPublicSignupEnabled(Boolean(enabled));
    }
    getPublicSignupStatus() {
        return this.feedbackService.getPublicSignupStatus();
    }
};
exports.FeedbackController = FeedbackController;
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('feedback'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "submitFeedback", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('feedback'),
    __param(0, (0, common_1.Query)('category')),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('storeId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "listFeedback", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Patch)('feedback/:id/triage'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "triageFeedback", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('telemetry'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "recordTelemetry", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('scorecard'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "getScorecard", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('cohort'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "getCohort", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('convert-launch'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "convertCohortToLaunch", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Post)('public-signup'),
    __param(0, (0, common_1.Body)('enabled')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Boolean]),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "setPublicSignup", null);
__decorate([
    (0, auth_decorators_js_1.Public)(),
    (0, common_1.Get)('public-signup'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], FeedbackController.prototype, "getPublicSignupStatus", null);
exports.FeedbackController = FeedbackController = __decorate([
    (0, common_1.Controller)('beta'),
    __metadata("design:paramtypes", [feedback_service_js_1.FeedbackService])
], FeedbackController);
//# sourceMappingURL=feedback.controller.js.map