import { type DbBackInStockAlert, type DbLocationStock, type DbProductVariant, type DbStockLocation, type DbStockMovement, type DbStockTransfer } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
export declare class InventoryService {
    private readonly database;
    private readonly notifications;
    constructor(database: DatabaseService, notifications: NotificationsService);
    getVariant(storeId: string, variantId: string): DbProductVariant;
    /**
     * Toggle inventory tracking, backorder policy, and low-stock threshold per variant (FR-INV-001, 003, 007).
     */
    updateVariantTracking(storeId: string, actorId: string, variantId: string, config: {
        trackInventory?: boolean;
        allowBackorder?: boolean;
        lowStockThreshold?: number;
    }): DbProductVariant;
    /**
     * Atomic stock reservation for checkout/orders — prevents overselling under parallel load (FR-INV-002, 003).
     */
    reserveOrderStock(storeId: string, items: Array<{
        variantId: string;
        quantity: number;
    }>, referenceId: string, actorId?: string): Promise<void>;
    /**
     * Atomic stock restoration on cancellation, return, or 30m reservation expiry (FR-INV-002, 012).
     */
    restoreOrderStock(storeId: string, items: Array<{
        variantId: string;
        quantity: number;
    }>, reason: string, referenceId: string, actorId?: string): void;
    /**
     * Manual stock adjustment with mandatory reason and immutable movement log (FR-INV-005, 006).
     */
    adjustStockManual(storeId: string, actorId: string, rawInput: unknown): Promise<{
        variant: DbProductVariant;
        movement: DbStockMovement;
    }>;
    /**
     * Immutable stock-movement history scoped to storeId (FR-INV-006).
     */
    getMovementHistory(storeId: string, variantId?: string): DbStockMovement[];
    /**
     * Lists variants at or below low-stock threshold (FR-INV-007).
     */
    getLowStockVariants(storeId: string): DbProductVariant[];
    /**
     * Bulk inline stock updates by variantId or SKU (FR-INV-008).
     */
    bulkUpdateStockInline(storeId: string, actorId: string, updates: Array<{
        variantId?: string;
        sku?: string;
        stockQty: number;
        reason?: string;
    }>): Promise<{
        updatedCount: number;
    }>;
    /**
     * Bulk CSV stock import (`sku,stock_qty,reason`) (FR-INV-008).
     */
    importStockCsv(storeId: string, actorId: string, csvText: string): Promise<{
        updatedCount: number;
        failedRows: {
            rowNumber: number;
            error: string;
        }[];
    }>;
    /**
     * Releases reserved stock for unpaid online-payment orders past 30-min timeout (FR-INV-012).
     */
    releaseExpiredReservations(nowMs?: number, targetStoreId?: string): {
        releasedOrders: number;
    };
    /**
     * Inventory valuation report (stock * cost price & retail price) (FR-INV-010).
     */
    getValuationReport(storeId: string): {
        variantsCount: number;
        totalUnits: number;
        totalCostValuationPiasters: number;
        totalRetailValuationPiasters: number;
        potentialGrossMarginPiasters: number;
    };
    private checkAndEmitLowStockAlert;
    /**
     * Registers a customer back-in-stock alert ("Notify me when available") (FR-INV-011).
     */
    registerBackInStockAlert(storeId: string, input: {
        productId: string;
        variantId?: string;
        customerPhone?: string;
        customerEmail?: string;
        channel?: 'whatsapp' | 'email';
    }): DbBackInStockAlert;
    /**
     * Lists back-in-stock alerts for a store.
     */
    listBackInStockAlerts(storeId: string, status?: string): DbBackInStockAlert[];
    /**
     * Triggers notifications for back-in-stock alerts when stock is replenished (FR-INV-011).
     */
    notifyBackInStockAlerts(storeId: string, variantId: string): Promise<{
        notifiedCount: number;
    }>;
    /**
     * Hardware barcode scanner lookup for instant stock queries & physical retail operations (HW-002).
     */
    lookupByBarcode(storeId: string, barcode: string): {
        variant: DbProductVariant;
        product?: unknown;
    };
    createLocation(storeId: string, actorId: string, input: {
        nameAr: string;
        nameEn?: string;
        address?: string;
        governorateId?: string;
        isDefault?: boolean;
    }): DbStockLocation;
    listLocations(storeId: string): DbStockLocation[];
    getLocationStock(storeId: string, locationId: string, variantId: string): number;
    adjustLocationStock(storeId: string, actorId: string, input: {
        locationId: string;
        variantId: string;
        delta: number;
        reason: string;
    }): DbLocationStock;
    transferStock(storeId: string, actorId: string, input: {
        fromLocationId: string;
        toLocationId: string;
        variantId: string;
        quantity: number;
        note?: string;
    }): DbStockTransfer;
}
//# sourceMappingURL=inventory.service.d.ts.map