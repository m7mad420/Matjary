"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const database_1 = require("@matjary/database");
const index_js_1 = require("./index.js");
(0, node_test_1.describe)('Matjary Background Worker Job Processors', () => {
    (0, node_test_1.it)('Processes outbox dispatch, exponential backoff notification retries, 30m reservation expiry, COD timeout sweep, courier retry queue, and 7/3/1-day renewal reminders', async () => {
        const db = new database_1.MatjaryDatabase(true);
        const worker = new index_js_1.MatjaryWorkerProcessors(db);
        const storeId = '00000000-0000-4000-8000-000000000101';
        const variantId = '00000000-0000-4000-8000-000000000401';
        // 1. Outbox dispatch
        db.outboxEvents.push({
            id: 'evt-1',
            storeId,
            eventType: 'marketing.meta_capi.event',
            payload: { eventName: 'Purchase' },
            status: 'pending',
            createdAt: new Date().toISOString(),
        });
        const outboxRes = await worker.processOutboxDispatch();
        strict_1.default.equal(outboxRes.dispatched, 1);
        strict_1.default.equal(db.outboxEvents[0].status, 'dispatched');
        // 2. Notification retries with exponential backoff
        strict_1.default.equal((0, index_js_1.computeExponentialBackoffMs)(1, 1000), 2000);
        strict_1.default.equal((0, index_js_1.computeExponentialBackoffMs)(3, 1000), 8000);
        db.notifications.push({
            id: 'notif-fail-1',
            storeId,
            channel: 'email',
            recipient: 'merchant@matjary.com',
            event: 'new_order',
            title: 'طلب جديد',
            body: 'تفاصيل الطلب',
            language: 'ar',
            status: 'failed',
            attempts: 1,
            read: false,
            createdAt: new Date().toISOString(),
        });
        const retryFail = await worker.processNotificationRetries({ deliver: async () => false });
        strict_1.default.equal(retryFail.retried, 1);
        strict_1.default.equal(retryFail.nextRetrySchedule[0].backoffMs, 4000);
        const retryOk = await worker.processNotificationRetries({ deliver: async () => true });
        strict_1.default.equal(retryOk.delivered, 1);
        strict_1.default.equal(db.notifications[0].status, 'sent');
        // 3. 30-min unpaid online order reservation expiry
        const initialStock = db.variants.get(variantId).stockQty;
        db.reserveStockAtomic(storeId, [{ variantId, quantity: 5 }], 'ord-exp-1');
        strict_1.default.equal(db.variants.get(variantId).stockQty, initialStock - 5);
        const nowMs = Date.now();
        db.orders.set('ord-exp-1', {
            id: 'ord-exp-1',
            storeId,
            orderNumber: 1001,
            customerId: 'cust-1',
            customerPhone: '+201012345678',
            customerName: 'عميل ١',
            source: 'storefront',
            language: 'ar',
            status: 'pending_payment',
            paymentMethod: 'card',
            paymentStatus: 'pending',
            fulfilmentStatus: 'unfulfilled',
            shippingMethod: 'courier',
            subtotalPiasters: 225000,
            discountPiasters: 0,
            shippingPiasters: 5000,
            codFeePiasters: 0,
            taxPiasters: 0,
            totalPiasters: 230000,
            shippingAddress: { governorateId: 'eg-cai' },
            unconfirmedFlagged: false,
            stockReserved: true,
            reservationExpiresAt: nowMs - 1000,
            items: [
                {
                    id: 'item-1',
                    variantId,
                    productId: '00000000-0000-4000-8000-000000000301',
                    titleSnapshot: 'قميص',
                    skuSnapshot: 'SHIRT-WHT-L',
                    optionsSnapshot: {},
                    unitPricePiasters: 45000,
                    costPricePiasters: 25000,
                    quantity: 5,
                    totalPiasters: 225000,
                },
            ],
            events: [],
            createdAt: new Date(nowMs - 31 * 60_000).toISOString(),
            updatedAt: new Date(nowMs - 31 * 60_000).toISOString(),
        });
        const expRes = worker.processUnpaidOrderReservationExpiry(nowMs);
        strict_1.default.equal(expRes.expiredOrders, 1);
        strict_1.default.equal(db.variants.get(variantId).stockQty, initialStock);
        strict_1.default.equal(db.orders.get('ord-exp-1').status, 'cancelled');
        // 4. Unconfirmed COD WhatsApp timeout sweep
        db.orders.set('ord-cod-1', {
            ...db.orders.get('ord-exp-1'),
            id: 'ord-cod-1',
            orderNumber: 1002,
            status: 'pending_confirmation',
            paymentMethod: 'cod',
            paymentStatus: 'cod_pending',
            unconfirmedFlagged: false,
            createdAt: new Date(nowMs - 90 * 60_000).toISOString(),
        });
        const codRes = worker.processUnconfirmedCodTimeouts(nowMs);
        strict_1.default.equal(codRes.flaggedOrders, 1);
        strict_1.default.equal(db.orders.get('ord-cod-1').unconfirmedFlagged, true);
        // 5. Courier retry queue
        db.orders.get('ord-cod-1').status = 'ready_to_ship';
        db.shipments.set('shp-retry-1', {
            id: 'shp-retry-1',
            storeId,
            orderId: 'ord-cod-1',
            carrier: 'bosta',
            awbNumber: 'QUEUED-1002',
            labelPdfUrl: '',
            trackingUrl: '',
            codAmountPiasters: 230000,
            status: 'queued_retry',
            queuedRetry: true,
            trackingEvents: [],
            createdAt: new Date().toISOString(),
        });
        const courierRes = await worker.processCourierRetryQueue({
            createShipment: async () => ({
                awbNumber: 'BST-CAI-88776655',
                labelPdfUrl: 'https://app.bosta.co/awb/BST-CAI-88776655/label.pdf',
                trackingUrl: 'https://bosta.co/tracking?track_num=BST-CAI-88776655',
            }),
        });
        strict_1.default.equal(courierRes.recovered, 1);
        strict_1.default.equal(db.shipments.get('shp-retry-1').queuedRetry, false);
        strict_1.default.equal(db.orders.get('ord-cod-1').status, 'shipped');
        // 6. 7 / 3 / 1-day subscription renewal reminders & grace suspension
        const sub = db.subscriptions.get(storeId);
        const periodEndMs = Date.parse(sub.currentPeriodEnd);
        const rem7 = worker.processSubscriptionRenewalReminders(periodEndMs - 7 * 86_400_000);
        strict_1.default.equal(rem7.remindersQueued, 1);
        const rem3 = worker.processSubscriptionRenewalReminders(periodEndMs - 3 * 86_400_000);
        strict_1.default.equal(rem3.remindersQueued, 1);
        const rem1 = worker.processSubscriptionRenewalReminders(periodEndMs - 1 * 86_400_000);
        strict_1.default.equal(rem1.remindersQueued, 1);
        // Trigger expiry -> enters 7-day grace -> after 8 days suspends storefront
        worker.processSubscriptionRenewalReminders(periodEndMs + 1000, 7);
        strict_1.default.equal(sub.status, 'past_due');
        const susp = worker.processSubscriptionRenewalReminders(periodEndMs + 8 * 86_400_000, 7);
        strict_1.default.equal(susp.suspendedCount, 1);
        strict_1.default.equal(db.stores.get(storeId).status, 'suspended');
    });
});
//# sourceMappingURL=worker.test.js.map