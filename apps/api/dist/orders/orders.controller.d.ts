import type { OrderStatus } from '@matjary/schemas';
import { type ApiRequest } from '../core/types.js';
import { OrdersService } from './orders.service.js';
export declare class OrdersController {
    private readonly orders;
    constructor(orders: OrdersService);
    calculateCheckout(req: ApiRequest, body: unknown): {
        input: {
            address: {
                phone: string;
                fullName: string;
                governorateId: string;
                cityId: string;
                streetAddress: string;
                email?: string | undefined;
                building?: string | undefined;
                floor?: string | undefined;
                apartment?: string | undefined;
                landmark?: string | undefined;
            };
            paymentMethod: "cod" | "card" | "wallet" | "fawry" | "instapay_manual";
            shippingMethod: "courier" | "self_delivery" | "pickup";
            language: "ar" | "en";
            whatsappConsent: boolean;
            items: {
                variantId: string;
                quantity: number;
            }[];
            notes?: string | undefined;
            discountCode?: string | undefined;
            instapayReceiptUrl?: string | undefined;
            captchaToken?: string | undefined;
        };
        normalizedPhone: string;
        governorate: import("@matjary/eg-geo").EgyptianGovernorate;
        city: import("@matjary/eg-geo").EgyptianCity;
        orderItems: import("@matjary/database").DbOrderItem[];
        appliedDiscount: import("@matjary/database").DbDiscountCode | undefined;
        subtotalPiasters: number;
        discountPiasters: number;
        shippingPiasters: number;
        codFeePiasters: number;
        taxPiasters: number;
        pricesIncludeVat: boolean;
        totalPiasters: number;
        estimatedDeliveryAr: string;
        estimatedDeliveryEn: string;
    };
    placeCheckout(req: ApiRequest, body: unknown): Promise<{
        order: import("@matjary/database").DbOrder;
        payment: import("@matjary/database").DbPayment;
        instapayInstructions: {
            instapayAddress: string | undefined;
        } | undefined;
    }>;
    trackPublic(req: ApiRequest, orderNumber: string, phone: string): {
        orderNumber: number;
        status: string;
        paymentMethod: string;
        paymentStatus: string;
        fulfilmentStatus: string;
        totalPiasters: number;
        items: {
            title: string;
            quantity: number;
            totalPiasters: number;
        }[];
        timeline: {
            status: string;
            createdAt: string;
        }[];
        shipment: {
            carrier: string;
            awbNumber: string;
            trackingUrl: string;
            status: string;
            trackingEvents: {
                status: string;
                descriptionAr: string;
                timestamp: string;
            }[];
        } | undefined;
    };
    listOrders(req: ApiRequest, search?: string, status?: string, paymentMethod?: string, governorateId?: string, source?: string, dateFrom?: string, dateTo?: string, unconfirmedOnly?: string): import("@matjary/database").DbOrder[];
    createManual(req: ApiRequest, body: unknown): Promise<{
        order: import("@matjary/database").DbOrder;
        payment: import("@matjary/database").DbPayment;
        instapayInstructions: {
            instapayAddress: string | undefined;
        } | undefined;
    }>;
    bulkAction(req: ApiRequest, body: {
        orderIds: string[];
        action: 'confirm' | 'change_status' | 'ship' | 'print_a4' | 'print_thermal_80mm';
        targetStatus?: OrderStatus;
    }): Promise<{
        total: number;
        created: number;
        queuedForRetry: number;
        labelPdfUrls: string[];
        shipments: import("@matjary/database").DbShipment[];
    } | {
        format: string;
        invoices: {
            format: "a4" | "thermal_80mm";
            width: string;
            locale: "ar" | "en";
            direction: string;
            storeName: string;
            taxRegistrationNumber: string | undefined;
            orderNumber: number;
            issuedAtCairo: string;
            customerName: string;
            customerPhone: string;
            items: import("@matjary/database").DbOrderItem[];
            subtotalPiasters: number;
            discountPiasters: number;
            shippingPiasters: number;
            codFeePiasters: number;
            taxPiasters: number;
            totalPiasters: number;
            html: string;
        }[];
        updatedCount?: undefined;
        status?: undefined;
    } | {
        updatedCount: number;
        status: "cancelled" | "refunded" | "delivered" | "returned" | "pending_payment" | "pending_confirmation" | "completed" | "returned_to_sender" | "failed_attempt" | "new" | "out_for_delivery" | "confirmed" | "processing" | "ready_to_ship" | "shipped" | "return_requested";
        format?: undefined;
        invoices?: undefined;
    }>;
    exportCsv(req: ApiRequest, columns?: string): {
        csv: string;
    };
    getDetail(req: ApiRequest, id: string): {
        order: import("@matjary/database").DbOrder;
        payment: import("@matjary/database").DbPayment | undefined;
        shipments: import("@matjary/database").DbShipment[];
        whatsappQuickContactUrl: string;
    };
    transitionStatus(req: ApiRequest, id: string, body: {
        toStatus: OrderStatus;
        notes?: string;
    }): Promise<import("@matjary/database").DbOrder>;
    editPreShipment(req: ApiRequest, id: string, body: unknown): Promise<import("@matjary/database").DbOrder>;
    cancelOrder(req: ApiRequest, id: string, body: {
        reason: string;
    }): Promise<import("@matjary/database").DbOrder>;
    addNote(req: ApiRequest, id: string, body: {
        note: string;
    }): import("@matjary/database").DbOrder;
    getInvoice(req: ApiRequest, id: string, format?: 'a4' | 'thermal_80mm', locale?: 'ar' | 'en'): {
        format: "a4" | "thermal_80mm";
        width: string;
        locale: "ar" | "en";
        direction: string;
        storeName: string;
        taxRegistrationNumber: string | undefined;
        orderNumber: number;
        issuedAtCairo: string;
        customerName: string;
        customerPhone: string;
        items: import("@matjary/database").DbOrderItem[];
        subtotalPiasters: number;
        discountPiasters: number;
        shippingPiasters: number;
        codFeePiasters: number;
        taxPiasters: number;
        totalPiasters: number;
        html: string;
    };
    requestReturn(req: ApiRequest, id: string, body: {
        type: 'return' | 'exchange';
        items: Array<{
            variantId: string;
            quantity: number;
        }>;
        reason: string;
        exchangeDetails?: string;
    }): Promise<import("@matjary/database").DbReturnRequest>;
    resolveReturn(req: ApiRequest, returnId: string, body: {
        action: 'approve' | 'reject' | 'receive_and_restock';
        notes?: string;
    }): Promise<import("@matjary/database").DbReturnRequest>;
    listReturns(req: ApiRequest, status?: string): import("@matjary/database").DbReturnRequest[];
    updateCodStatus(req: ApiRequest, id: string, body: {
        status: 'pending_collection' | 'collected_by_courier' | 'settled_to_merchant' | 'disputed';
        notes?: string;
    }): {
        orderId: string;
        codCollectionStatus: "pending_collection" | "collected_by_courier" | "settled_to_merchant" | "disputed";
    };
    createSettlement(req: ApiRequest, body: {
        carrier: string;
        orderIds: string[];
        courierFeesPiasters?: number;
        bankAccountOrWallet?: string;
    }): import("@matjary/database").DbCodSettlement;
    listSettlements(req: ApiRequest): import("@matjary/database").DbCodSettlement[];
    updateTags(req: ApiRequest, id: string, body: {
        tags: string[];
    }): import("@matjary/database").DbOrder;
    assignStaff(req: ApiRequest, id: string, body: {
        staffId: string;
        staffName: string;
    }): import("@matjary/database").DbOrder;
    cancelFromTracking(req: ApiRequest, body: {
        orderId: string;
        phone: string;
        reason: string;
    }): Promise<{
        cancelled: boolean;
        status: string;
        reason: string;
    }>;
}
//# sourceMappingURL=orders.controller.d.ts.map