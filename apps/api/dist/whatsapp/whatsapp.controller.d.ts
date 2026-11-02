import { type ApiRequest } from '../core/types.js';
import { WhatsappService } from './whatsapp.service.js';
export declare class WhatsappController {
    private readonly whatsapp;
    constructor(whatsapp: WhatsappService);
    connect(req: ApiRequest, body: {
        wabaId: string;
        phoneNumberId: string;
        displayPhone: string;
        displayName: string;
        accessToken: string;
        codTimeoutMinutes?: number;
    }): {
        connection: import("@matjary/database").DbWaConnection;
        templates: import("@matjary/database").DbWaTemplate[];
    };
    getConnection(req: ApiRequest): {
        connection: import("@matjary/database").DbWaConnection | null;
        quota: {
            planCode: "starter" | "growth" | "pro" | "free_trial";
            includedQuota: number;
            messagesUsedMonth: number;
            remainingIncluded: number;
            overageMessages: number;
            extraCostPiastersMonth: number;
        };
    };
    updateSettings(req: ApiRequest, body: {
        eventToggles?: Record<string, boolean>;
        codTimeoutMinutes?: number;
    }): import("@matjary/database").DbWaConnection;
    listTemplates(req: ApiRequest): import("@matjary/database").DbWaTemplate[];
    submitTemplate(req: ApiRequest, body: {
        name: string;
        category: 'UTILITY' | 'MARKETING';
        language: 'ar' | 'en';
        bodyText: string;
        buttons?: string[];
    }): import("@matjary/database").DbWaTemplate;
    sendMarketing(req: ApiRequest, body: {
        customerPhone: string;
        templateName: string;
        bodyText?: string;
    }): Promise<import("@matjary/database").DbWaMessage>;
    listMessages(req: ApiRequest, orderId?: string): import("@matjary/database").DbWaMessage[];
    getQuota(req: ApiRequest): {
        planCode: "starter" | "growth" | "pro" | "free_trial";
        includedQuota: number;
        messagesUsedMonth: number;
        remainingIncluded: number;
        overageMessages: number;
        extraCostPiastersMonth: number;
    };
    ingestWebhook(req: ApiRequest, body: unknown): Promise<{
        processed: number;
        results: Record<string, unknown>[];
    }>;
    sweepTimeouts(req: ApiRequest): Promise<{
        flaggedCount: number;
    }>;
}
//# sourceMappingURL=whatsapp.controller.d.ts.map