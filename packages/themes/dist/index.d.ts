export type ThemeSectionType = 'hero_banner' | 'slider' | 'featured_products' | 'collections' | 'category_grid' | 'testimonials' | 'image_with_text' | 'video' | 'faq' | 'newsletter' | 'whatsapp_cta' | 'trust_badges';
export interface ThemeSection {
    id: string;
    type: ThemeSectionType;
    visible?: boolean;
    settings: Record<string, unknown>;
}
export interface StoreBrandingConfig {
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor: string;
    accentColor: string;
    arabicFont: 'Cairo' | 'Tajawal' | 'Readex Pro' | 'Alexandria';
    latinFont: 'Inter' | 'Plus Jakarta Sans';
    buttonStyle: 'rounded' | 'pill' | 'sharp';
}
export interface ThemeConfig {
    id: string;
    name: string;
    nameAr: string;
    descriptionAr: string;
    descriptionEn: string;
    industry: 'fashion' | 'grocery' | 'electronics' | 'handmade' | 'beauty' | 'general';
    defaultPrimaryColor: string;
    defaultAccentColor: string;
    defaultButtonStyle: 'rounded' | 'pill' | 'sharp';
    sections: ThemeSection[];
}
export declare const CORE_THEMES: ThemeConfig[];
export interface LegalPageTemplate {
    slug: 'privacy-policy' | 'terms-of-service' | 'return-policy' | 'shipping-policy';
    titleAr: string;
    titleEn: string;
    contentAr: string;
    contentEn: string;
}
/**
 * Bilingual Legal Templates aligned with Egyptian Consumer Protection Law 181/2018 & PDPL 151/2020 (FR-STB-005, NFR-LEG-002).
 */
export declare const LEGAL_PAGE_TEMPLATES: LegalPageTemplate[];
export declare function getThemeById(id: string): ThemeConfig | undefined;
//# sourceMappingURL=index.d.ts.map