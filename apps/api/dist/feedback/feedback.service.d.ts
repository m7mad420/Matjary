import { DatabaseService } from '../core/database.service.js';
import type { SubmitFeedbackDto, RecordTelemetryDto, TriageFeedbackDto } from './feedback.dto.js';
import type { DbFeedback } from '@matjary/database';
export declare class FeedbackService {
    private readonly db;
    constructor(db: DatabaseService);
    submitFeedback(storeId: string | undefined, userId: string | undefined, dto: SubmitFeedbackDto): DbFeedback;
    listFeedback(filter?: {
        category?: string;
        status?: string;
        storeId?: string;
    }): DbFeedback[];
    triageFeedback(id: string, dto: TriageFeedbackDto): DbFeedback;
    recordTelemetry(storeId: string | undefined, dto: RecordTelemetryDto): {
        timestamp: string;
        storeId?: string;
        event: string;
        category: string;
        properties: Record<string, unknown>;
        id: string;
    };
    getBetaExitScorecard(): {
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
    getBetaCohort(): import("@matjary/database").DbBetaParticipant[];
    convertBetaCohortToLaunch(): {
        convertedCount: number;
        promoCode: string;
    };
    setPublicSignupEnabled(enabled: boolean): {
        isPublicSignupEnabled: boolean;
    };
    getPublicSignupStatus(): {
        isPublicSignupEnabled: boolean;
    };
}
//# sourceMappingURL=feedback.service.d.ts.map