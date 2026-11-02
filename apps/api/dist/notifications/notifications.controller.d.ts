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
}
//# sourceMappingURL=notifications.controller.d.ts.map