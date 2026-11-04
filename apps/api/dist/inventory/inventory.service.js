"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const database_1 = require("@matjary/database");
const eg_geo_1 = require("@matjary/eg-geo");
const schemas_1 = require("@matjary/schemas");
const database_service_js_1 = require("../core/database.service.js");
const types_js_1 = require("../core/types.js");
const notifications_service_js_1 = require("../notifications/notifications.service.js");
let InventoryService = class InventoryService {
    database;
    notifications;
    constructor(database, notifications) {
        this.database = database;
        this.notifications = notifications;
    }
    getVariant(storeId, variantId) {
        const variant = this.database.db.variants.get(variantId);
        if (!variant && this.database.db.variants.size > 0) {
            throw new common_1.NotFoundException(`Variant ${variantId} not found`);
        }
        return this.database.db.assertTenant(storeId, variant);
    }
    /**
     * Toggle inventory tracking, backorder policy, and low-stock threshold per variant (FR-INV-001, 003, 007).
     */
    updateVariantTracking(storeId, actorId, variantId, config) {
        const variant = this.getVariant(storeId, variantId);
        const before = {
            trackInventory: variant.trackInventory,
            allowBackorder: variant.allowBackorder,
            lowStockThreshold: variant.lowStockThreshold,
        };
        if (config.trackInventory !== undefined)
            variant.trackInventory = config.trackInventory;
        if (config.allowBackorder !== undefined)
            variant.allowBackorder = config.allowBackorder;
        if (config.lowStockThreshold !== undefined) {
            if (config.lowStockThreshold < 0)
                throw new common_1.BadRequestException('lowStockThreshold cannot be negative');
            variant.lowStockThreshold = config.lowStockThreshold;
        }
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'inventory.tracking_updated',
            entity: 'variant',
            entityId: variantId,
            before,
            after: {
                trackInventory: variant.trackInventory,
                allowBackorder: variant.allowBackorder,
                lowStockThreshold: variant.lowStockThreshold,
            },
        });
        return variant;
    }
    /**
     * Atomic stock reservation for checkout/orders — prevents overselling under parallel load (FR-INV-002, 003).
     */
    async reserveOrderStock(storeId, items, referenceId, actorId = 'checkout') {
        this.database.db.reserveStockAtomic(storeId, items, referenceId, actorId);
        for (const item of items) {
            const variant = this.database.db.variants.get(item.variantId);
            if (variant) {
                await this.checkAndEmitLowStockAlert(storeId, variant);
            }
        }
    }
    /**
     * Atomic stock restoration on cancellation, return, or 30m reservation expiry (FR-INV-002, 012).
     */
    restoreOrderStock(storeId, items, reason, referenceId, actorId = 'system') {
        this.database.db.restoreStockAtomic(storeId, items, reason, referenceId, actorId);
    }
    /**
     * Manual stock adjustment with mandatory reason and immutable movement log (FR-INV-005, 006).
     */
    async adjustStockManual(storeId, actorId, rawInput) {
        const input = (0, types_js_1.validateWithZod)(schemas_1.StockAdjustmentSchema, rawInput);
        const variant = this.getVariant(storeId, input.variantId);
        const newBalance = variant.stockQty + input.delta;
        if (!variant.allowBackorder && newBalance < 0) {
            throw new common_1.ConflictException(new database_1.InsufficientStockError(variant.sku, variant.stockQty, Math.abs(input.delta)).message);
        }
        const previousBalance = variant.stockQty;
        variant.stockQty = newBalance;
        const movement = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            variantId: variant.id,
            delta: input.delta,
            balanceAfter: newBalance,
            reason: input.notes ? `${input.reason}: ${input.notes}` : input.reason,
            actorId,
            createdAt: new Date().toISOString(),
        };
        this.database.db.stockMovements.push(movement);
        if (previousBalance <= 0 && newBalance > 0) {
            await this.notifyBackInStockAlerts(storeId, variant.id);
        }
        await this.checkAndEmitLowStockAlert(storeId, variant);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'inventory.manual_adjustment',
            entity: 'variant',
            entityId: variant.id,
            after: { sku: variant.sku, delta: input.delta, balanceAfter: newBalance, reason: input.reason },
        });
        return {
            variant,
            movement: structuredClone(movement),
        };
    }
    /**
     * Immutable stock-movement history scoped to storeId (FR-INV-006).
     */
    getMovementHistory(storeId, variantId) {
        const items = this.database.db.filterByTenant(storeId, this.database.db.stockMovements);
        const filtered = variantId ? items.filter((m) => m.variantId === variantId) : items;
        return filtered.map((m) => structuredClone(m));
    }
    /**
     * Lists variants at or below low-stock threshold (FR-INV-007).
     */
    getLowStockVariants(storeId) {
        const store = this.database.getStoreOrThrow(storeId);
        const globalThreshold = store.settings.lowStockThreshold;
        return this.database.db
            .filterByTenant(storeId, this.database.db.variants.values())
            .filter((v) => {
            if (!v.trackInventory)
                return false;
            const threshold = v.lowStockThreshold ?? globalThreshold;
            return v.stockQty <= threshold;
        });
    }
    /**
     * Bulk inline stock updates by variantId or SKU (FR-INV-008).
     */
    async bulkUpdateStockInline(storeId, actorId, updates) {
        const tenantVariants = this.database.db.filterByTenant(storeId, this.database.db.variants.values());
        const bySku = new Map(tenantVariants.map((v) => [v.sku, v]));
        let updatedCount = 0;
        for (const upd of updates) {
            if (!Number.isInteger(upd.stockQty) || upd.stockQty < 0) {
                throw new common_1.BadRequestException(`Invalid stockQty: ${upd.stockQty}`);
            }
            const variant = upd.variantId
                ? this.getVariant(storeId, upd.variantId)
                : upd.sku
                    ? bySku.get(upd.sku)
                    : undefined;
            if (!variant) {
                throw new common_1.NotFoundException(`Variant not found for update (${upd.variantId || upd.sku})`);
            }
            const delta = upd.stockQty - variant.stockQty;
            if (delta === 0)
                continue;
            variant.stockQty = upd.stockQty;
            this.database.db.stockMovements.push({
                id: (0, node_crypto_1.randomUUID)(),
                storeId,
                variantId: variant.id,
                delta,
                balanceAfter: variant.stockQty,
                reason: upd.reason || 'correction',
                actorId,
                createdAt: new Date().toISOString(),
            });
            updatedCount += 1;
            await this.checkAndEmitLowStockAlert(storeId, variant);
        }
        return { updatedCount };
    }
    /**
     * Bulk CSV stock import (`sku,stock_qty,reason`) (FR-INV-008).
     */
    async importStockCsv(storeId, actorId, csvText) {
        const lines = csvText.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
        if (lines.length < 2) {
            return { updatedCount: 0, failedRows: [] };
        }
        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
        const iSku = headers.indexOf('sku');
        const iQty = headers.indexOf('stock_qty');
        const iReason = headers.indexOf('reason');
        if (iSku < 0 || iQty < 0) {
            throw new common_1.BadRequestException('Stock CSV must include sku and stock_qty columns');
        }
        const updates = [];
        const failedRows = [];
        const tenantSkus = new Set(this.database.db.filterByTenant(storeId, this.database.db.variants.values()).map((v) => v.sku));
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(',').map((c) => c.trim());
            const sku = cols[iSku];
            const qty = Number(cols[iQty]);
            if (!sku || !tenantSkus.has(sku)) {
                failedRows.push({ rowNumber: i + 1, error: `Unknown SKU '${sku}'` });
                continue;
            }
            if (Number.isNaN(qty) || !Number.isInteger(qty) || qty < 0) {
                failedRows.push({ rowNumber: i + 1, error: `Invalid stock_qty for SKU '${sku}'` });
                continue;
            }
            updates.push({
                sku,
                stockQty: qty,
                reason: (iReason >= 0 && cols[iReason]) || 'correction',
            });
        }
        const res = await this.bulkUpdateStockInline(storeId, actorId, updates);
        return { updatedCount: res.updatedCount, failedRows };
    }
    /**
     * Releases reserved stock for unpaid online-payment orders past 30-min timeout (FR-INV-012).
     */
    releaseExpiredReservations(nowMs = Date.now(), targetStoreId) {
        let releasedOrders = 0;
        for (const order of this.database.db.orders.values()) {
            if (targetStoreId && order.storeId !== targetStoreId)
                continue;
            if (order.status === 'pending_payment' &&
                order.paymentStatus === 'pending' &&
                order.stockReserved &&
                order.reservationExpiresAt !== undefined &&
                order.reservationExpiresAt <= nowMs) {
                this.restoreOrderStock(order.storeId, order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })), 'reservation_expired_30m', order.id, 'system_expiry_worker');
                order.stockReserved = false;
                order.status = 'cancelled';
                order.paymentStatus = 'failed';
                order.updatedAt = new Date(nowMs).toISOString();
                order.events.push({
                    id: (0, node_crypto_1.randomUUID)(),
                    fromStatus: 'pending_payment',
                    toStatus: 'cancelled',
                    actorType: 'system',
                    notes: 'Unpaid online payment reservation expired after 30 minutes (FR-INV-012)',
                    createdAt: order.updatedAt,
                });
                releasedOrders += 1;
            }
        }
        return { releasedOrders };
    }
    /**
     * Inventory valuation report (stock * cost price & retail price) (FR-INV-010).
     */
    getValuationReport(storeId) {
        const variants = this.database.db.filterByTenant(storeId, this.database.db.variants.values());
        let totalUnits = 0;
        let totalCostValuationPiasters = 0;
        let totalRetailValuationPiasters = 0;
        for (const v of variants) {
            if (v.stockQty > 0) {
                totalUnits += v.stockQty;
                totalCostValuationPiasters += v.stockQty * (v.costPricePiasters ?? 0);
                totalRetailValuationPiasters += v.stockQty * v.pricePiasters;
            }
        }
        return {
            variantsCount: variants.length,
            totalUnits,
            totalCostValuationPiasters,
            totalRetailValuationPiasters,
            potentialGrossMarginPiasters: totalRetailValuationPiasters - totalCostValuationPiasters,
        };
    }
    async checkAndEmitLowStockAlert(storeId, variant) {
        if (!variant.trackInventory)
            return;
        const store = this.database.getStoreOrThrow(storeId);
        const threshold = variant.lowStockThreshold ?? store.settings.lowStockThreshold;
        if (variant.stockQty <= threshold) {
            await this.notifications.notifyMerchant({
                storeId,
                event: 'low_stock',
                titleAr: `تنبيه انخفاض المخزون (${variant.sku})`,
                titleEn: `Low Stock Alert (${variant.sku})`,
                bodyAr: `الكمية المتبقية للمنتج ${variant.sku} هي ${variant.stockQty} قطع فقط.`,
                bodyEn: `Remaining stock for SKU ${variant.sku} is down to ${variant.stockQty} units.`,
                payload: { variantId: variant.id, sku: variant.sku, stockQty: variant.stockQty },
            });
        }
    }
    /**
     * Registers a customer back-in-stock alert ("Notify me when available") (FR-INV-011).
     */
    registerBackInStockAlert(storeId, input) {
        this.database.getStoreOrThrow(storeId);
        const channel = input.channel || (input.customerPhone ? 'whatsapp' : 'email');
        if (channel === 'whatsapp' && !input.customerPhone) {
            throw new common_1.BadRequestException('Phone number is required for WhatsApp back-in-stock alerts');
        }
        if (channel === 'email' && !input.customerEmail) {
            throw new common_1.BadRequestException('Email address is required for email back-in-stock alerts');
        }
        const cleanPhone = input.customerPhone ? ((0, eg_geo_1.normalizeEgyptianPhone)(input.customerPhone) ?? input.customerPhone) : undefined;
        const alert = {
            id: (0, node_crypto_1.randomUUID)(),
            storeId,
            productId: input.productId,
            variantId: input.variantId,
            customerPhone: cleanPhone,
            customerEmail: input.customerEmail,
            channel,
            status: 'pending',
            createdAt: new Date().toISOString(),
        };
        this.database.db.backInStockAlerts.set(alert.id, alert);
        return alert;
    }
    /**
     * Lists back-in-stock alerts for a store.
     */
    listBackInStockAlerts(storeId, status) {
        const alerts = this.database.db.filterByTenant(storeId, this.database.db.backInStockAlerts.values());
        return status ? alerts.filter((a) => a.status === status) : alerts;
    }
    /**
     * Triggers notifications for back-in-stock alerts when stock is replenished (FR-INV-011).
     */
    async notifyBackInStockAlerts(storeId, variantId) {
        const variant = this.database.db.variants.get(variantId);
        if (!variant || variant.stockQty <= 0)
            return { notifiedCount: 0 };
        const alerts = this.database.db
            .filterByTenant(storeId, this.database.db.backInStockAlerts.values())
            .filter((a) => a.status === 'pending' && (a.variantId === variantId || (!a.variantId && a.productId === variant.productId)));
        let notifiedCount = 0;
        const nowIso = new Date().toISOString();
        for (const alert of alerts) {
            alert.status = 'notified';
            alert.notifiedAt = nowIso;
            notifiedCount += 1;
        }
        return { notifiedCount };
    }
    /**
     * Hardware barcode scanner lookup for instant stock queries & physical retail operations (HW-002).
     */
    lookupByBarcode(storeId, barcode) {
        this.database.getStoreOrThrow(storeId);
        const variants = this.database.db.filterByTenant(storeId, this.database.db.variants.values());
        const matched = variants.find((v) => v.barcode === barcode || v.sku === barcode);
        if (!matched) {
            throw new common_1.NotFoundException(`No product variant found matching barcode or SKU '${barcode}'`);
        }
        const product = this.database.db.products.get(matched.productId);
        return {
            variant: matched,
            product: product ? this.database.db.assertTenant(storeId, product) : undefined,
        };
    }
    // ========================================================
    // Phase 3: Multi-Location Inventory & Branch Transfers (FR-INV-009)
    // ========================================================
    createLocation(storeId, actorId, input) {
        this.database.getStoreOrThrow(storeId);
        if (!input.nameAr?.trim()) {
            throw new common_1.BadRequestException('Location Arabic name is required');
        }
        const loc = {
            id: `loc_${(0, node_crypto_1.randomUUID)()}`,
            storeId,
            nameAr: input.nameAr.trim(),
            nameEn: input.nameEn?.trim(),
            address: input.address?.trim(),
            governorateId: input.governorateId,
            isDefault: input.isDefault ?? false,
            active: true,
            createdAt: new Date().toISOString(),
        };
        if (loc.isDefault) {
            for (const existing of this.database.db.stockLocations.values()) {
                if (existing.storeId === storeId)
                    existing.isDefault = false;
            }
        }
        this.database.db.stockLocations.set(loc.id, loc);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'create_stock_location',
            entity: 'inventory_location',
            entityType: 'inventory_location',
            entityId: loc.id,
            metadata: { nameAr: loc.nameAr, isDefault: loc.isDefault },
        });
        return loc;
    }
    listLocations(storeId) {
        const list = Array.from(this.database.db.stockLocations.values()).filter((l) => l.storeId === storeId);
        if (list.length === 0) {
            // Auto-provision default primary warehouse location
            const defaultLoc = {
                id: `loc_default_${storeId.slice(0, 8)}`,
                storeId,
                nameAr: 'المخزن الرئيسي',
                nameEn: 'Main Warehouse',
                isDefault: true,
                active: true,
                createdAt: new Date().toISOString(),
            };
            this.database.db.stockLocations.set(defaultLoc.id, defaultLoc);
            return [defaultLoc];
        }
        return list;
    }
    getLocationStock(storeId, locationId, variantId) {
        const key = `${storeId}:${locationId}:${variantId}`;
        return this.database.db.locationStocks.get(key)?.stockQty ?? 0;
    }
    adjustLocationStock(storeId, actorId, input) {
        const loc = this.database.db.stockLocations.get(input.locationId);
        if (!loc || loc.storeId !== storeId) {
            throw new common_1.NotFoundException(`Location '${input.locationId}' not found`);
        }
        const variant = this.getVariant(storeId, input.variantId);
        const key = `${storeId}:${input.locationId}:${input.variantId}`;
        const currentQty = this.getLocationStock(storeId, input.locationId, input.variantId);
        const newQty = currentQty + input.delta;
        if (newQty < 0 && !variant.allowBackorder) {
            throw new database_1.InsufficientStockError(variant.id, Math.abs(input.delta), currentQty);
        }
        const record = {
            id: key,
            storeId,
            locationId: input.locationId,
            variantId: input.variantId,
            stockQty: newQty,
            updatedAt: new Date().toISOString(),
        };
        this.database.db.locationStocks.set(key, record);
        return record;
    }
    transferStock(storeId, actorId, input) {
        if (input.fromLocationId === input.toLocationId) {
            throw new common_1.BadRequestException('Source and destination locations cannot be the same');
        }
        if (input.quantity <= 0) {
            throw new common_1.BadRequestException('Transfer quantity must be greater than zero');
        }
        const variant = this.getVariant(storeId, input.variantId);
        const fromStock = this.getLocationStock(storeId, input.fromLocationId, input.variantId);
        if (fromStock < input.quantity && !variant.allowBackorder) {
            throw new database_1.InsufficientStockError(variant.id, input.quantity, fromStock);
        }
        // Deduct from source and add to destination
        this.adjustLocationStock(storeId, actorId, {
            locationId: input.fromLocationId,
            variantId: input.variantId,
            delta: -input.quantity,
            reason: 'transfer_out',
        });
        this.adjustLocationStock(storeId, actorId, {
            locationId: input.toLocationId,
            variantId: input.variantId,
            delta: input.quantity,
            reason: 'transfer_in',
        });
        const transfer = {
            id: `trf_${(0, node_crypto_1.randomUUID)()}`,
            storeId,
            fromLocationId: input.fromLocationId,
            toLocationId: input.toLocationId,
            variantId: input.variantId,
            quantity: input.quantity,
            status: 'completed',
            note: input.note,
            createdBy: actorId,
            createdAt: new Date().toISOString(),
        };
        this.database.db.stockTransfers.set(transfer.id, transfer);
        this.database.recordAudit({
            storeId,
            actorType: 'merchant',
            actorId,
            action: 'transfer_inventory',
            entity: 'stock_transfer',
            entityType: 'stock_transfer',
            entityId: transfer.id,
            metadata: {
                from: input.fromLocationId,
                to: input.toLocationId,
                variantId: input.variantId,
                quantity: input.quantity,
            },
        });
        return transfer;
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        notifications_service_js_1.NotificationsService])
], InventoryService);
//# sourceMappingURL=inventory.service.js.map