import type { ApiRequest } from '../core/types.js';
import { NotificationsService } from './notifications.service.js';
export declare class NotificationsController {
    private readonly notifications;
    constructor(notifications: NotificationsService);
    list(req: ApiRequest, unreadOnly?: string): import("@matjary/database").DbNotification[];
    markRead(req: ApiRequest, id: string): import("@matjary/database").DbNotification;
    getPreferences(req: ApiRequest): Record<string, string[]>;
    updatePreferences(req: ApiRequest, body: Record<string, string[]>): Record<string, string[]>;
    getVapid(): {
        publicKey: string;
        protocol: string;
    };
    subscribeWebPush(req: ApiRequest, body: {
        endpoint: string;
        keys: {
            p256dh: string;
            auth: string;
        };
    }): import("./notifications.service.js").WebPushSubscriptionRecord;
    stream(req: ApiRequest): import("rxjs").Observable<{
        data: import("./notifications.service.js").RealtimeStoreEvent;
    }>;
    listTemplates(req: ApiRequest): import("@matjary/database").DbNotificationTemplate[];
    saveTemplate(req: ApiRequest, body: {
        event: string;
        channel: 'email' | 'sms' | 'whatsapp';
        titleAr: string;
        bodyAr: string;
        titleEn?: string;
        bodyEn?: string;
    }): import("@matjary/database").DbNotificationTemplate;
    testFallback(req: ApiRequest, body: {
        phone: string;
        text: string;
        forceSms?: boolean;
    }): Promise<{
        delivered: boolean;
        channelUsed: "whatsapp" | "sms";
        fallbackTriggered: boolean;
    }>;
}
//# sourceMappingURL=notifications.controller.d.ts.map