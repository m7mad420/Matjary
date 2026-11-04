"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_EXCHANGE_RATES_TO_EGP = exports.Money = exports.REGIONAL_VAT_RATES = void 0;
exports.piastersToEgp = piastersToEgp;
exports.egpToPiasters = egpToPiasters;
exports.formatEgp = formatEgp;
exports.calculateVatPiasters = calculateVatPiasters;
exports.calculateDiscountPiasters = calculateDiscountPiasters;
exports.calculateProratedUpgradePiasters = calculateProratedUpgradePiasters;
exports.convertMinorUnits = convertMinorUnits;
exports.calculateRegionalVat = calculateRegionalVat;
exports.REGIONAL_VAT_RATES = {
    EGP: 14, // Egypt 14%
    SAR: 15, // Saudi Arabia 15%
    AED: 5, // UAE 5%
    USD: 0, // Zero-rated
};
class Money {
    piasters;
    currency;
    constructor(piasters, currency = 'EGP') {
        if (!Number.isInteger(piasters)) {
            throw new TypeError(`Piasters must be an integer, received: ${piasters}`);
        }
        this.piasters = piasters;
        this.currency = currency;
    }
    static fromPiasters(piasters, currency = 'EGP') {
        return new Money(Math.round(piasters), currency);
    }
    static fromEGP(egp) {
        return new Money(Math.round(egp * 100), 'EGP');
    }
    static fromMajorUnits(amount, currency = 'EGP') {
        return new Money(Math.round(amount * 100), currency);
    }
    toEGP() {
        return this.piasters / 100;
    }
    toMajorUnits() {
        return this.piasters / 100;
    }
    add(other) {
        if (this.currency !== other.currency) {
            throw new Error(`Cannot add Money with different currencies: ${this.currency} vs ${other.currency}`);
        }
        return new Money(this.piasters + other.piasters, this.currency);
    }
    subtract(other) {
        if (this.currency !== other.currency) {
            throw new Error(`Cannot subtract Money with different currencies: ${this.currency} vs ${other.currency}`);
        }
        return new Money(this.piasters - other.piasters, this.currency);
    }
    multiply(factor) {
        return new Money(Math.round(this.piasters * factor), this.currency);
    }
    applyPercentage(percentage) {
        return new Money(Math.round((this.piasters * percentage) / 100), this.currency);
    }
    format(locale = 'ar') {
        const value = this.toMajorUnits();
        const formattedNum = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(value);
        if (this.currency === 'EGP') {
            return locale === 'ar' ? `${formattedNum} ج.م` : `EGP ${formattedNum}`;
        }
        if (this.currency === 'SAR') {
            return locale === 'ar' ? `${formattedNum} ر.س` : `SAR ${formattedNum}`;
        }
        if (this.currency === 'AED') {
            return locale === 'ar' ? `${formattedNum} د.إ` : `AED ${formattedNum}`;
        }
        return `$${formattedNum}`;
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
/**
 * Currency conversion for regional expansion (NFR-L10N-003).
 * Base conversion rates relative to 1 EGP.
 */
exports.DEFAULT_EXCHANGE_RATES_TO_EGP = {
    EGP: 1.0,
    SAR: 13.0, // 1 SAR ~ 13.0 EGP
    AED: 13.3, // 1 AED ~ 13.3 EGP
    USD: 49.0, // 1 USD ~ 49.0 EGP
};
function convertMinorUnits(amountMinorUnits, fromCurrency, toCurrency, customRates = exports.DEFAULT_EXCHANGE_RATES_TO_EGP) {
    if (fromCurrency === toCurrency)
        return amountMinorUnits;
    const fromRateInEgp = customRates[fromCurrency] ?? 1.0;
    const toRateInEgp = customRates[toCurrency] ?? 1.0;
    const egpAmount = amountMinorUnits * fromRateInEgp;
    return Math.round(egpAmount / toRateInEgp);
}
/**
 * Regional VAT calculation helper (NFR-L10N-003).
 */
function calculateRegionalVat(taxableMinorUnits, currency = 'EGP', inclusive = true) {
    const vatRate = exports.REGIONAL_VAT_RATES[currency] ?? 14;
    const res = calculateVatPiasters(taxableMinorUnits, vatRate, inclusive);
    return {
        vatMinorUnits: res.vatPiasters,
        netMinorUnits: res.netAmountPiasters,
        grossMinorUnits: res.grossAmountPiasters,
        vatRatePercent: vatRate,
    };
}
//# sourceMappingURL=index.js.map