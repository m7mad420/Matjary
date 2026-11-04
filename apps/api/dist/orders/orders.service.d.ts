import { type OrderStatus } from '@matjary/schemas';
import type { DbDiscountCode, DbOrder, DbOrderItem, DbReturnRequest, DbCodSettlement } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { CustomersService } from '../customers/customers.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { MarketingService } from '../marketing/marketing.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { ShippingService } from '../shipping/shipping.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
export declare class OrdersService {
    private readonly database;
    private readonly entitlements;
    private readonly inventory;
    private readonly shipping;
    private readonly payments;
    private readonly customers;
    private readonly marketing;
    private readonly whatsapp;
    private readonly notifications;
    private readonly checkoutVelocity;
    constructor(database: DatabaseService, entitlements: EntitlementsService, inventory: InventoryService, shipping: ShippingService, payments: PaymentsService, customers: CustomersService, marketing: MarketingService, whatsapp: WhatsappService, notifications: NotificationsService);
    /**
     * Computes itemized checkout summary in integer piasters (subtotal, discount, shipping, COD fee, 14% VAT, grand total) (FR-PAY-003).
     */
    calculateCheckoutSummary(storeId: string, rawInput: unknown): {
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
        orderItems: DbOrderItem[];
        appliedDiscount: DbDiscountCode | undefined;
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
    /**
     * Single-page guest checkout creating store-scoped #1001 order atomically (FR-STF-008, FR-PAY-001, FR-ORD-001).
     */
    placeCheckoutOrder(storeId: string, rawInput: unknown, clientIp?: string): Promise<{
        order: DbOrder;
        payment: import("@matjary/database").DbPayment;
        instapayInstructions: {
            instapayAddress: string | undefined;
        } | undefined;
    }>;
    /**
     * Manual order creation from dashboard with source selection (whatsapp, instagram, facebook, phone, manual) (FR-ORD-007).
     */
    createManualOrder(storeId: string, actorId: string, rawInput: unknown): Promise<{
        order: DbOrder;
        payment: import("@matjary/database").DbPayment;
        instapayInstructions: {
            instapayAddress: string | undefined;
        } | undefined;
    }>;
    getOrder(storeId: string, orderId: string): DbOrder;
    getOrderDetail(storeId: string, orderId: string): {
        order: DbOrder;
        payment: import("@matjary/database").DbPayment | undefined;
        shipments: import("@matjary/database").DbShipment[];
        whatsappQuickContactUrl: string;
    };
    /**
     * Order list with search (#orderNumber, customer name, phone) and filters (status, paymentMethod, governorateId, source, date range) (FR-ORD-004).
     */
    listOrders(storeId: string, filters?: {
        search?: string;
        status?: string;
        paymentMethod?: string;
        governorateId?: string;
        source?: string;
        dateFrom?: string;
        dateTo?: string;
        unconfirmedOnly?: boolean;
    }): DbOrder[];
    /**
     * Enforces strict Order State Machine transitions & records immutable timeline event (FR-ORD-002, FR-ORD-011).
     */
    transitionOrderStatus(storeId: string, actorId: string, orderId: string, toStatus: OrderStatus, notes?: string): Promise<DbOrder>;
    addInternalNote(storeId: string, actorId: string, orderId: string, internalNote: string): DbOrder;
    /**
     * Edits order before shipment with automatic recalculation and atomic inventory diff adjustment (FR-ORD-006).
     */
    editOrderPreShipment(storeId: string, actorId: string, orderId: string, rawInput: unknown): Promise<DbOrder>;
    /**
     * Cancels order with mandatory reason, restocking items and triggering refund where paid (FR-ORD-008).
     */
    cancelOrder(storeId: string, actorId: string, orderId: string, reason: string): Promise<DbOrder>;
    /**
     * Bulk order actions: confirm, change_status, ship, print, export (FR-ORD-004).
     */
    bulkOrderAction(storeId: string, actorId: string, input: {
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
            items: DbOrderItem[];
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
        status: "cancelled" | "refunded" | "delivered" | "returned" | "pending_payment" | "new" | "completed" | "pending_confirmation" | "returned_to_sender" | "failed_attempt" | "confirmed" | "out_for_delivery" | "processing" | "ready_to_ship" | "shipped" | "return_requested";
        format?: undefined;
        invoices?: undefined;
    }>;
    /**
     * Generates printable A4 & 80mm thermal receipt invoice HTML + structured JSON (FR-ORD-009, HW-001).
     */
    generatePrintableInvoice(storeId: string, orderId: string, format?: 'a4' | 'thermal_80mm', locale?: 'ar' | 'en'): {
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
        items: DbOrderItem[];
        subtotalPiasters: number;
        discountPiasters: number;
        shippingPiasters: number;
        codFeePiasters: number;
        taxPiasters: number;
        totalPiasters: number;
        html: string;
    };
    /**
     * Exports store orders to CSV with selectable columns (FR-ORD-014).
     */
    exportOrdersCsv(storeId: string, selectedColumns?: string[]): string;
    /**
     * Public guest order tracking by orderNumber + mobile number without login (FR-STF-010).
     */
    trackOrderPublic(storeId: string, rawOrderNumber: string | number, rawPhone: string): {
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
    private enforceCheckoutAntiFraud;
    /**
     * Computes risk score (0-100) and flags high-risk Egyptian COD orders (FR-ORD-013).
     */
    computeOrderRiskScore(storeId: string, params: {
        phone: string;
        totalPiasters: number;
        customerId?: string;
    }): {
        riskScore: number;
        riskTier: 'low' | 'medium' | 'high';
        riskFlags: string[];
    };
    /**
     * Submits a return or exchange request for an order (FR-ORD-010).
     */
    requestReturn(storeId: string, orderId: string, input: {
        type: 'return' | 'exchange';
        items: Array<{
            variantId: string;
            quantity: number;
        }>;
        reason: string;
        exchangeDetails?: string;
    }): Promise<DbReturnRequest>;
    /**
     * Resolves a return request (approve, reject, receive and restock inventory) (FR-ORD-010).
     */
    resolveReturn(storeId: string, returnId: string, actorId: string, action: 'approve' | 'reject' | 'receive_and_restock', notes?: string): Promise<DbReturnRequest>;
    /**
     * Lists return and exchange requests for store.
     */
    listReturns(storeId: string, status?: string): DbReturnRequest[];
    /**
     * Updates COD collection and remittance status for an order (FR-ORD-012).
     */
    updateCodCollectionStatus(storeId: string, orderId: string, status: 'pending_collection' | 'collected_by_courier' | 'settled_to_merchant' | 'disputed', notes?: string): {
        orderId: string;
        codCollectionStatus: "pending_collection" | "collected_by_courier" | "settled_to_merchant" | "disputed";
    };
    /**
     * Creates a COD courier settlement payout batch (FR-ORD-012).
     */
    createCodSettlementBatch(storeId: string, carrier: string, orderIds: string[], courierFeesPiasters?: number, bankAccountOrWallet?: string): DbCodSettlement;
    /**
     * Lists COD settlements.
     */
    listCodSettlements(storeId: string): DbCodSettlement[];
    /**
     * Updates customizable tags on an order (FR-ORD-015).
     */
    updateOrderTags(storeId: string, orderId: string, tags: string[]): DbOrder;
    /**
     * Assigns an order to a staff member (FR-ORD-015).
     */
    assignOrderStaff(storeId: string, orderId: string, staffId: string, staffName: string): DbOrder;
    /**
     * Processes customer cancellation request from tracking page (FR-ORD-016).
     */
    requestCustomerCancellation(storeId: string, orderId: string, phone: string, reason: string): Promise<{
        cancelled: boolean;
        status: string;
        reason: string;
    }>;
}
//# sourceMappingURL=orders.service.d.ts.map