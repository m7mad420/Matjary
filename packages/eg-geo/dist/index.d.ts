export interface EgyptianCity {
    id: string;
    nameAr: string;
    nameEn: string;
}
export interface EgyptianGovernorate {
    id: string;
    code: string;
    nameAr: string;
    nameEn: string;
    zone: 'cairo_giza' | 'alexandria' | 'delta' | 'canal' | 'upper_egypt' | 'frontier';
    bostaZoneCode: string;
    defaultDeliveryDays: string;
    cities: EgyptianCity[];
}
export declare const EGYPTIAN_GOVERNORATES: EgyptianGovernorate[];
export declare function getGovernorateById(id?: string | null): EgyptianGovernorate | undefined;
export declare function getCityById(governorateId?: string | null, cityId?: string | null): EgyptianCity | undefined;
export declare function getAllGovernorates(): EgyptianGovernorate[];
/**
 * Normalizes an Egyptian mobile phone number (010, 011, 012, 015) to E.164 (+201XXXXXXXXX).
 * Supports Eastern Arabic digits (٠١٠...) as well as Western digits (SRS DR-004, CON-7).
 */
export declare function normalizeEgyptianPhone(rawPhone?: string | null): string | null;
export declare function isValidEgyptianPhone(rawPhone?: string | null): boolean;
/**
 * Normalizes Arabic & Latin text for typo-tolerant search indexing & querying (SRS FR-STF-003).
 * Unifies Alef/Hamza variants, Taa Marbuta/Haa, Alef Maqsura/Yaa, strips tashkeel & tatweel.
 */
export declare function normalizeArabicText(input?: string | null): string;
export declare function levenshteinDistance(a?: string | null, b?: string | null): number;
export declare function fuzzyArabicMatch(text?: string | null, query?: string | null, maxTypos?: number): boolean;
export interface RegionalDivision {
    id: string;
    countryCode: 'EG' | 'SA' | 'AE';
    code: string;
    nameAr: string;
    nameEn: string;
    cities: Array<{
        id: string;
        nameAr: string;
        nameEn: string;
    }>;
}
export declare const SAUDI_REGIONS: RegionalDivision[];
export declare const UAE_EMIRATES: RegionalDivision[];
export declare function normalizeSaudiPhone(raw: string): string | null;
export declare function normalizeUaePhone(raw: string): string | null;
//# sourceMappingURL=index.d.ts.map