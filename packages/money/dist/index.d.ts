export type Piasters = number;
export declare class Money {
    readonly piasters: Piasters;
    readonly currency = "EGP";
    constructor(piasters: number);
    static fromPiasters(piasters: number): Money;
    static fromEGP(egp: number): Money;
    toEGP(): number;
    add(other: Money): Money;
    subtract(other: Money): Money;
    multiply(factor: number): Money;
    applyPercentage(percentage: number): Money;
    format(locale?: 'ar' | 'en'): string;
}
export declare function piastersToEgp(piasters: number): number;
export declare function egpToPiasters(egp: number): number;
export declare function formatEgp(piasters: number, locale?: 'ar' | 'en'): string;
/**
 * Calculates Egyptian VAT (default 14%) in integer piasters (SRS FR-SET-003).
 * - If inclusive=true, extracts embedded VAT from tax-inclusive total without adding to grand total.
 * - If inclusive=false, computes additional VAT to add onto subtotal.
 */
export declare function calculateVatPiasters(taxableAmountPiasters: number, vatRatePercent?: number, inclusive?: boolean): {
    vatPiasters: number;
    netAmountPiasters: number;
    grossAmountPiasters: number;
};
/**
 * Computes discount amount in integer piasters for percentage, fixed_amount, or free_shipping (FR-MKT-001).
 */
export declare function calculateDiscountPiasters(subtotalPiasters: number, shippingPiasters: number, type: 'percentage' | 'fixed_amount' | 'free_shipping', value: number): {
    itemDiscountPiasters: number;
    shippingDiscountPiasters: number;
};
/**
 * Calculates prorated charge in integer piasters for an immediate mid-cycle subscription upgrade (FR-SUB-007).
 */
export declare function calculateProratedUpgradePiasters(currentPlanPricePiasters: number, newPlanPricePiasters: number, daysRemaining: number, totalCycleDays?: number): number;
//# sourceMappingURL=index.d.ts.map