import { type Observable } from 'rxjs';
import type { DbNotification } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
export interface RealtimeStoreEvent {
    storeId: string;
    event: string;
    data: Record<string, unknown>;
    timestamp: string;
}
export interface WebPushSubscriptionRecord {
    id: string;
    storeId: string;
    userId: string;
    endpoint: string;
    keys: {
        p256dh: string;
        auth: string;
    };
    createdAt: string;
}
export declare class NotificationsService {
    private readonly database;
    private readonly realtimeStream$;
    private readonly webPushSubscriptions;
    private readonly vapidPublicKey;
    constructor(database: DatabaseService);
    getVapidConfig(): {
        publicKey: string;
        protocol: string;
    };
    registerWebPushSubscription(storeId: string, userId: string, sub: {
        endpoint: string;
        keys: {
            p256dh: string;
            auth: string;
        };
    }): WebPushSubscriptionRecord;
    getMerchantPreferences(storeId: string): Record<string, string[]>;
    updateMerchantPreferences(storeId: string, actorId: string, prefs: Record<string, string[]>): Record<string, string[]>;
    /**
     * Real-time Server-Sent Events (SSE) stream scoped strictly to tenant storeId (FR-ORD-003, COM-002).
     */
    subscribeStoreEvents(storeId: string): Observable<{
        data: RealtimeStoreEvent;
    }>;
    emitRealtimeEvent(storeId: string, event: string, data: Record<string, unknown>): void;
    /**
     * Dispatches merchant notifications according to configured preferences across in_app, web_push, email, sms, whatsapp.
     */
    notifyMerchant(params: {
        storeId: string;
        event: string;
        titleAr: string;
        titleEn: string;
        bodyAr: string;
        bodyEn: string;
        payload?: Record<string, unknown>;
    }): Promise<DbNotification[]>;
    /**
     * Sends customer notification in the exact language used at checkout (FR-NTF-004),
     * with optional SMS fallback when WhatsApp fails (FR-NTF-005).
     */
    notifyCustomer(params: {
        storeId: string;
        event: string;
        channel: DbNotification['channel'];
        recipient: string;
        language: 'ar' | 'en';
        titleAr: string;
        titleEn: string;
        bodyAr: string;
        bodyEn: string;
        smsFallbackOnWhatsappFailure?: boolean;
    }): Promise<DbNotification>;
    sendChannelNotification(params: {
        storeId: string;
        channel: DbNotification['channel'];
        recipient: string;
        event: string;
        title: string;
        body: string;
        language: 'ar' | 'en';
    }): Promise<DbNotification>;
    computeExponentialBackoffMs(attempts: number): number;
    /**
     * Retries failed/queued notifications with exponential backoff (FR-NTF-006).
     */
    retryFailedNotifications(storeId?: string, maxAttempts?: number): Promise<{
        retried: number;
        recovered: number;
    }>;
    listNotifications(storeId: string, unreadOnly?: boolean): DbNotification[];
    markAsRead(storeId: string, notificationId: string): DbNotification;
}
//# sourceMappingURL=notifications.service.d.ts.map