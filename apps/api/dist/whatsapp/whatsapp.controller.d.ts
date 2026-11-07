import type { Response } from 'express';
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
    verifyMetaWebhook(mode: string | undefined, verifyToken: string | undefined, challenge: string | undefined, res: Response): void;
    ingestWebhook(req: ApiRequest & {
        rawBody?: Buffer;
    }, body: unknown): Promise<{
        processed: number;
        results: Record<string, unknown>[];
    }>;
    sweepTimeouts(req: ApiRequest): Promise<{
        flaggedCount: number;
    }>;
    listConversations(req: ApiRequest, status?: 'open' | 'pending' | 'resolved', assignedStaffId?: string): import("@matjary/database").DbWaConversation[];
    getConversation(req: ApiRequest, id: string): {
        conversation: import("@matjary/database").DbWaConversation;
        messages: import("@matjary/database").DbWaMessage[];
        recentOrders: import("@matjary/database").DbOrder[];
    };
    replyConversation(req: ApiRequest, id: string, body: {
        text: string;
        mediaUrl?: string;
    }): Promise<{
        success: boolean;
        message: import("@matjary/database").DbWaMessage;
    }>;
    assignConversation(req: ApiRequest, id: string, body: {
        staffId: string;
        staffName: string;
    }): import("@matjary/database").DbWaConversation;
    updateStatus(req: ApiRequest, id: string, body: {
        status: 'open' | 'pending' | 'resolved';
    }): import("@matjary/database").DbWaConversation;
    getQuickReplies(req: ApiRequest): {
        id: string;
        shortcut: string;
        title: string;
        textAr: string;
        textEn?: string;
    }[];
    testAlert(req: ApiRequest, body: {
        alertType: 'new_order' | 'low_stock' | 'cancellation';
        orderNumber?: number;
        totalEgp?: number;
    }): Promise<{
        sent: boolean;
        reason: string;
        recipient?: undefined;
        messageId?: undefined;
    } | {
        sent: boolean;
        recipient: string;
        messageId: string;
        reason?: undefined;
    }>;
    createCampaign(req: ApiRequest, body: {
        name: string;
        segment: 'all' | 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery';
        templateName: string;
        templateLanguage?: string;
        variables?: Record<string, string>;
        scheduledAt?: string;
    }): import("@matjary/database").DbWaBroadcastCampaign;
    executeCampaign(req: ApiRequest, id: string): Promise<import("@matjary/database").DbWaBroadcastCampaign>;
    listCampaigns(req: ApiRequest): import("@matjary/database").DbWaBroadcastCampaign[];
    checkoutOrder(req: ApiRequest, body: {
        customerName: string;
        customerPhone: string;
        shippingAddress: {
            governorateId?: string;
            cityId?: string;
            streetAddress: string;
            building?: string;
            floor?: string;
            apartment?: string;
            landmark?: string;
        };
        items: Array<{
            variantId: string;
            quantity: number;
        }>;
        notes?: string;
    }): Promise<{
        order: import("@matjary/database").DbOrder;
        whatsappDeepLink: string;
        formattedMessage: string;
    }>;
}
//# sourceMappingURL=whatsapp.controller.d.ts.map