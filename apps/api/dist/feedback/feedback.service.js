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
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeedbackService = void 0;
const common_1 = require("@nestjs/common");
const database_service_js_1 = require("../core/database.service.js");
let FeedbackService = class FeedbackService {
    db;
    constructor(db) {
        this.db = db;
    }
    submitFeedback(storeId, userId, dto) {
        return this.db.db.submitFeedback({
            storeId,
            userId,
            category: dto.category,
            rating: dto.rating,
            message: dto.message,
            screen: dto.screen,
            viewport: dto.viewport,
            userAgent: dto.userAgent,
        });
    }
    listFeedback(filter) {
        return this.db.db.listFeedback(filter);
    }
    triageFeedback(id, dto) {
        return this.db.db.triageFeedback(id, dto.status, dto.resolutionNotes);
    }
    recordTelemetry(storeId, dto) {
        return this.db.db.recordTelemetryEvent({
            storeId,
            event: dto.event,
            category: dto.category,
            properties: dto.properties,
        });
    }
    getBetaExitScorecard() {
        return this.db.db.computeBetaExitMetrics();
    }
    getBetaCohort() {
        return this.db.db.getBetaCohort();
    }
    convertBetaCohortToLaunch() {
        return this.db.db.convertBetaCohortToLaunchOffer('BETA_LAUNCH_OFFER');
    }
    setPublicSignupEnabled(enabled) {
        this.db.db.isPublicSignupEnabled = enabled;
        return { isPublicSignupEnabled: enabled };
    }
    getPublicSignupStatus() {
        return { isPublicSignupEnabled: this.db.db.isPublicSignupEnabled };
    }
};
exports.FeedbackService = FeedbackService;
exports.FeedbackService = FeedbackService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService])
], FeedbackService);
//# sourceMappingURL=feedback.service.js.map