import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { type DbNotification, type MatjaryDatabase } from '@matjary/database';
export interface CourierRetryTransport {
    createShipment(params: {
        storeId: string;
        orderNumber: string;
        codAmountPiasters: number;
    }): Promise<{
        awbNumber: string;
        labelPdfUrl: string;
        trackingUrl: string;
    }>;
}
export interface NotificationTransport {
    deliver(notification: DbNotification): Promise<boolean>;
}
export declare function computeExponentialBackoffMs(attempts: number, baseMs?: number, maxMs?: number): number;
/**
 * Background Job Processors for Matjary Phase 1 (Sprints 1–7):
 * 1. Outbox event dispatch
 * 2. Notification retries with exponential backoff
 * 3. Unpaid online-payment order stock reservation expiry (30m) (FR-INV-012)
 * 4. Unconfirmed COD WhatsApp timeout flagging (FR-WAP-006)
 * 5. Courier shipment retry queue on Bosta recovery (NFR-AVL-006)
 * 6. 7 / 3 / 1-day subscription renewal reminders & 7-day grace suspension (FR-SUB-005, FR-SUB-006)
 */
export declare class MatjaryWorkerProcessors {
    private readonly db;
    private readonly sentReminders;
    constructor(db?: MatjaryDatabase);
    /**
     * 1. Outbox Dispatch Processor
     */
    processOutboxDispatch(handler?: (event: {
        id: string;
        storeId?: string;
        eventType: string;
        payload: unknown;
    }) => Promise<void>): Promise<{
        dispatched: number;
        failed: number;
    }>;
    /**
     * 2. Notification Retries with Exponential Backoff (FR-NTF-006)
     */
    processNotificationRetries(transport?: NotificationTransport, maxAttempts?: number): Promise<{
        retried: number;
        delivered: number;
        nextRetrySchedule: {
            notificationId: string;
            backoffMs: number;
        }[];
    }>;
    /**
     * 3. Unpaid Online-Order Reservation Expiry (30 minutes default) (FR-INV-012)
     */
    processUnpaidOrderReservationExpiry(nowMs?: number): {
        expiredOrders: number;
    };
    /**
     * 4. Unconfirmed COD WhatsApp Timeout Sweep (FR-WAP-006)
     */
    processUnconfirmedCodTimeouts(nowMs?: number): {
        flaggedOrders: number;
    };
    /**
     * 5. Courier Retry Queue on Bosta Outage Recovery (NFR-AVL-006)
     */
    processCourierRetryQueue(courier: CourierRetryTransport): Promise<{
        retried: number;
        recovered: number;
    }>;
    /**
     * 6. 7 / 3 / 1-Day Subscription Renewal Reminders & 7-Day Grace Suspension (FR-SUB-005, FR-SUB-006)
     */
    processSubscriptionRenewalReminders(nowMs?: number, gracePeriodDays?: number): {
        remindersQueued: number;
        suspendedCount: number;
    };
    /**
     * 7. Outgoing Webhook Dispatch Processor with exponential retries (FR-INT-002)
     */
    processWebhookDispatch(): Promise<{
        processed: number;
        retried: number;
    }>;
    /**
     * 8. Google Sheets Orders Auto-Sync Processor (FR-INT-004)
     */
    processGoogleSheetsSync(): Promise<{
        syncedStores: number;
        totalOrders: number;
    }>;
    /**
     * 9. Email Marketing Campaign Batch Processor (FR-MKT-008)
     */
    processEmailCampaignQueue(): Promise<{
        dispatchedCampaigns: number;
    }>;
}
export declare function startBullMqRuntime(redisUrl?: string): {
    connection: Redis;
    queues: {
        outbox: Queue<any, any, string, any, any, string>;
        notifications: Queue<any, any, string, any, any, string>;
        orderReservations: Queue<any, any, string, any, any, string>;
        codTimeouts: Queue<any, any, string, any, any, string>;
        courierRetries: Queue<any, any, string, any, any, string>;
        subscriptionRenewals: Queue<any, any, string, any, any, string>;
    };
    workers: (Worker<any, {
        dispatched: number;
        failed: number;
    }, string> | Worker<any, {
        retried: number;
        delivered: number;
        nextRetrySchedule: {
            notificationId: string;
            backoffMs: number;
        }[];
    }, string> | Worker<any, {
        expiredOrders: number;
    }, string> | Worker<any, {
        flaggedOrders: number;
    }, string> | Worker<any, {
        remindersQueued: number;
        suspendedCount: number;
    }, string>)[];
    processors: MatjaryWorkerProcessors;
};
//# sourceMappingURL=index.d.ts.map