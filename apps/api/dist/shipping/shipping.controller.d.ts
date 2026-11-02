import type { ApiRequest } from '../core/types.js';
import { ShippingService } from './shipping.service.js';
export declare class ShippingController {
    private readonly shipping;
    constructor(shipping: ShippingService);
    listGovernorates(): import("@matjary/eg-geo").EgyptianGovernorate[];
    listZones(req: ApiRequest): import("@matjary/database").DbShippingZone[];
    createZone(req: ApiRequest, body: unknown): import("@matjary/database").DbShippingZone;
    deleteZone(req: ApiRequest, id: string): {
        deleted: boolean;
        zoneId: string;
    };
    quote(req: ApiRequest, body: {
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
    connectBosta(req: ApiRequest, body: {
        apiKey: string;
    }): Promise<{
        connected: boolean;
        carrier: string;
    }>;
    createShipment(req: ApiRequest, body: {
        orderId: string;
        notes?: string;
    }): Promise<import("@matjary/database").DbShipment>;
    createBulk(req: ApiRequest, body: {
        orderIds: string[];
    }): Promise<{
        total: number;
        created: number;
        queuedForRetry: number;
        labelPdfUrls: string[];
        shipments: import("@matjary/database").DbShipment[];
    }>;
    listShipments(req: ApiRequest): import("@matjary/database").DbShipment[];
    retryQueued(req: ApiRequest): Promise<{
        retried: number;
        succeeded: number;
    }>;
    bostaWebhook(body: {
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
}
//# sourceMappingURL=shipping.controller.d.ts.map