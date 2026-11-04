import type { DbCourierPickup, DbOrder, DbShipment, DbShippingZone } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
export declare class ShippingService {
    private readonly database;
    private readonly entitlements;
    private readonly whatsapp;
    private readonly notifications;
    constructor(database: DatabaseService, entitlements: EntitlementsService, whatsapp: WhatsappService, notifications: NotificationsService);
    listGovernorates(): import("@matjary/eg-geo").EgyptianGovernorate[];
    createZone(storeId: string, actorId: string, rawInput: unknown): DbShippingZone;
    listZones(storeId: string): DbShippingZone[];
    deleteZone(storeId: string, actorId: string, zoneId: string): {
        deleted: boolean;
        zoneId: string;
    };
    /**
     * Computes shipping fee in integer piasters supporting flat rates, free-over threshold,
     * extra-kg weight rate, per-item surcharge, self-delivery, and store pickup (FR-SHP-001..004).
     */
    calculateShippingQuote(storeId: string, params: {
        governorateId: string;
        cityId: string;
        shippingMethod: 'courier' | 'self_delivery' | 'pickup';
        subtotalPiasters: number;
        totalWeightGrams: number;
        totalItemsCount: number;
    }): {
        shippingPiasters: number;
        codAvailable: boolean;
        estimatedDeliveryAr: string;
        estimatedDeliveryEn: string;
        governorate: import("@matjary/eg-geo").EgyptianGovernorate;
        city: import("@matjary/eg-geo").EgyptianCity;
        zoneId?: undefined;
    } | {
        zoneId: string;
        shippingPiasters: number;
        codAvailable: boolean;
        estimatedDeliveryAr: string;
        estimatedDeliveryEn: string;
        governorate: import("@matjary/eg-geo").EgyptianGovernorate;
        city: import("@matjary/eg-geo").EgyptianCity;
    };
    connectCourier(storeId: string, actorId: string, apiKey: string, carrier?: string): Promise<{
        connected: boolean;
        carrier: string;
    }>;
    /**
     * Creates single Bosta shipment with COD amount, AWB & label PDF URL.
     * Gracefully queues shipment for background retry if Bosta API is experiencing an outage (FR-SHP-006, 007, NFR-AVL-006).
     */
    createShipment(storeId: string, actorId: string, orderId: string, options?: {
        carrier?: string;
        notes?: string;
    }): Promise<DbShipment>;
    createBulkShipments(storeId: string, actorId: string, orderIds: string[]): Promise<{
        total: number;
        created: number;
        queuedForRetry: number;
        labelPdfUrls: string[];
        shipments: DbShipment[];
    }>;
    /**
     * Retries queued shipments when Bosta recovers from outage (NFR-AVL-006).
     */
    retryQueuedShipments(targetStoreId?: string): Promise<{
        retried: number;
        succeeded: number;
    }>;
    /**
     * Processes Bosta status webhook, updating order fulfilment & notifying customer (FR-SHP-008, 009).
     */
    handleCourierWebhook(payload: {
        awbNumber: string;
        status: 'picked_up' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'failed_attempt' | 'returned';
        descriptionAr?: string;
        timestamp?: string;
    }): Promise<{
        awbNumber: string;
        shipmentStatus: string;
        orderId: string;
        orderStatus: string;
        paymentStatus: string;
        fulfilmentStatus: string;
    }>;
    listShipments(storeId: string): DbShipment[];
    /**
     * Schedules a courier pickup request for ready-to-ship packages (FR-SHP-010).
     */
    schedulePickupRequest(storeId: string, actorId: string, input: {
        carrier: string;
        pickupDate: string;
        timeWindow: 'morning' | 'afternoon' | 'evening';
        packageCount: number;
        warehouseAddress: {
            governorateCode: string;
            city: string;
            streetAddress: string;
            contactPhone: string;
        };
        notes?: string;
    }): Promise<DbCourierPickup>;
    listPickupRequests(storeId: string): DbCourierPickup[];
    /**
     * Supports partial order fulfillment (shipping some items of an order separately) (FR-SHP-012).
     */
    fulfillOrderPartial(storeId: string, actorId: string, orderId: string, input: {
        items: Array<{
            sku: string;
            quantity: number;
        }>;
        carrier?: string;
        notes?: string;
    }): Promise<{
        shipment: DbShipment;
        order: DbOrder;
    }>;
    private buildShipmentRequest;
    /**
     * Real-time courier rate & delivery time comparison engine across Bosta, Mylerz, Aramex, J&T (FR-SHP-011).
     */
    compareCourierRates(params: {
        storeId: string;
        destinationGovId: string;
        weightGrams: number;
        codAmountPiasters?: number;
    }): {
        carrier: "bosta" | "mylerz" | "aramex" | "jnt";
        carrierNameAr: string;
        ratePiasters: number;
        formattedRate: string;
        etaDays: string;
        isCheapest: boolean;
        isFastest: boolean;
    }[];
}
//# sourceMappingURL=shipping.service.d.ts.map