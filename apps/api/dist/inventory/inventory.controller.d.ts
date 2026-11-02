import type { ApiRequest } from '../core/types.js';
import { InventoryService } from './inventory.service.js';
export declare class InventoryController {
    private readonly inventory;
    constructor(inventory: InventoryService);
    updateTracking(req: ApiRequest, variantId: string, body: {
        trackInventory?: boolean;
        allowBackorder?: boolean;
        lowStockThreshold?: number;
    }): import("@matjary/database").DbProductVariant;
    adjustStock(req: ApiRequest, body: unknown): Promise<{
        variant: import("@matjary/database").DbProductVariant;
        movement: import("@matjary/database").DbStockMovement;
    }>;
    getMovements(req: ApiRequest, variantId?: string): import("@matjary/database").DbStockMovement[];
    getLowStock(req: ApiRequest): import("@matjary/database").DbProductVariant[];
    bulkInline(req: ApiRequest, body: {
        updates: Array<{
            variantId?: string;
            sku?: string;
            stockQty: number;
            reason?: string;
        }>;
    }): Promise<{
        updatedCount: number;
    }>;
    importStockCsv(req: ApiRequest, body: {
        csv: string;
    }): Promise<{
        updatedCount: number;
        failedRows: {
            rowNumber: number;
            error: string;
        }[];
    }>;
    getValuation(req: ApiRequest): {
        variantsCount: number;
        totalUnits: number;
        totalCostValuationPiasters: number;
        totalRetailValuationPiasters: number;
        potentialGrossMarginPiasters: number;
    };
    releaseExpired(req: ApiRequest): {
        releasedOrders: number;
    };
}
//# sourceMappingURL=inventory.controller.d.ts.map