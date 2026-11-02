import { FeedbackService } from './feedback.service.js';
import type { ApiRequest } from '../core/types.js';
import type { SubmitFeedbackDto, RecordTelemetryDto, TriageFeedbackDto } from './feedback.dto.js';
export declare class FeedbackController {
    private readonly feedbackService;
    constructor(feedbackService: FeedbackService);
    submitFeedback(req: ApiRequest, body: SubmitFeedbackDto): import("@matjary/database").DbFeedback;
    listFeedback(category?: string, status?: string, storeId?: string): import("@matjary/database").DbFeedback[];
    triageFeedback(id: string, body: TriageFeedbackDto): import("@matjary/database").DbFeedback;
    recordTelemetry(req: ApiRequest, body: RecordTelemetryDto): {
        timestamp: string;
        storeId?: string;
        event: string;
        category: string;
        properties: Record<string, unknown>;
        id: string;
    };
    getScorecard(): {
        totalParticipants: number;
        milestone: "M5";
        status: "accepted" | "in_review";
        targets: {
            liveStorePct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            medianSetupMinutes: {
                target: number;
                actual: number;
                passed: boolean;
            };
            realOrdersCount: {
                target: number;
                actual: number;
                passed: boolean;
            };
            checkoutConversionPct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            whatsappCodAdoptionPct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            openP1Defects: {
                target: number;
                actual: number;
                passed: boolean;
            };
            storefrontAvailabilityPct: {
                target: number;
                actual: number;
                passed: boolean;
            };
            merchantCsatScore: {
                target: number;
                actual: number;
                passed: boolean;
            };
        };
        allPassed: boolean;
    };
    getCohort(): import("@matjary/database").DbBetaParticipant[];
    convertCohortToLaunch(): {
        convertedCount: number;
        promoCode: string;
    };
    setPublicSignup(enabled: boolean): {
        isPublicSignupEnabled: boolean;
    };
    getPublicSignupStatus(): {
        isPublicSignupEnabled: boolean;
    };
}
//# sourceMappingURL=feedback.controller.d.ts.map