"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Money = void 0;
exports.piastersToEgp = piastersToEgp;
exports.egpToPiasters = egpToPiasters;
exports.formatEgp = formatEgp;
exports.calculateVatPiasters = calculateVatPiasters;
exports.calculateDiscountPiasters = calculateDiscountPiasters;
exports.calculateProratedUpgradePiasters = calculateProratedUpgradePiasters;
class Money {
    piasters;
    currency = 'EGP';
    constructor(piasters) {
        if (!Number.isInteger(piasters)) {
            throw new TypeError(`Piasters must be an integer, received: ${piasters}`);
        }
        this.piasters = piasters;
    }
    static fromPiasters(piasters) {
        return new Money(Math.round(piasters));
    }
    static fromEGP(egp) {
        return new Money(Math.round(egp * 100));
    }
    toEGP() {
        return this.piasters / 100;
    }
    add(other) {
        return new Money(this.piasters + other.piasters);
    }
    subtract(other) {
        return new Money(this.piasters - other.piasters);
    }
    multiply(factor) {
        return new Money(Math.round(this.piasters * factor));
    }
    applyPercentage(percentage) {
        return new Money(Math.round((this.piasters * percentage) / 100));
    }
    format(locale = 'ar') {
        const egpValue = this.toEGP();
        const formattedNum = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(egpValue);
        if (locale === 'ar') {
            return `${formattedNum} ج.م`;
        }
        return `EGP ${formattedNum}`;
    }
}
exports.Money = Money;
function piastersToEgp(piasters) {
    return piasters / 100;
}
function egpToPiasters(egp) {
    return Math.round(egp * 100);
}
function formatEgp(piasters, locale = 'ar') {
    return Money.fromPiasters(piasters).format(locale);
}
/**
 * Calculates Egyptian VAT (default 14%) in integer piasters (SRS FR-SET-003).
 * - If inclusive=true, extracts embedded VAT from tax-inclusive total without adding to grand total.
 * - If inclusive=false, computes additional VAT to add onto subtotal.
 */
function calculateVatPiasters(taxableAmountPiasters, vatRatePercent = 14, inclusive = true) {
    if (vatRatePercent <= 0 || taxableAmountPiasters <= 0) {
        return {
            vatPiasters: 0,
            netAmountPiasters: taxableAmountPiasters,
            grossAmountPiasters: taxableAmountPiasters,
        };
    }
    if (inclusive) {
        const netAmountPiasters = Math.round((taxableAmountPiasters * 100) / (100 + vatRatePercent));
        const vatPiasters = taxableAmountPiasters - netAmountPiasters;
        return {
            vatPiasters,
            netAmountPiasters,
            grossAmountPiasters: taxableAmountPiasters,
        };
    }
    const vatPiasters = Math.round((taxableAmountPiasters * vatRatePercent) / 100);
    return {
        vatPiasters,
        netAmountPiasters: taxableAmountPiasters,
        grossAmountPiasters: taxableAmountPiasters + vatPiasters,
    };
}
/**
 * Computes discount amount in integer piasters for percentage, fixed_amount, or free_shipping (FR-MKT-001).
 */
function calculateDiscountPiasters(subtotalPiasters, shippingPiasters, type, value) {
    if (type === 'free_shipping') {
        return { itemDiscountPiasters: 0, shippingDiscountPiasters: Math.max(0, shippingPiasters) };
    }
    if (type === 'percentage') {
        const pct = Math.min(100, Math.max(0, value));
        const raw = Math.round((subtotalPiasters * pct) / 100);
        return {
            itemDiscountPiasters: Math.min(subtotalPiasters, raw),
            shippingDiscountPiasters: 0,
        };
    }
    return {
        itemDiscountPiasters: Math.min(subtotalPiasters, Math.max(0, Math.round(value))),
        shippingDiscountPiasters: 0,
    };
}
/**
 * Calculates prorated charge in integer piasters for an immediate mid-cycle subscription upgrade (FR-SUB-007).
 */
function calculateProratedUpgradePiasters(currentPlanPricePiasters, newPlanPricePiasters, daysRemaining, totalCycleDays = 30) {
    if (newPlanPricePiasters <= currentPlanPricePiasters || daysRemaining <= 0 || totalCycleDays <= 0) {
        return 0;
    }
    const diff = newPlanPricePiasters - currentPlanPricePiasters;
    return Math.max(0, Math.round((diff * daysRemaining) / totalCycleDays));
}
//# sourceMappingURL=index.js.map