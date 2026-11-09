'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getLocaleDirection, type SupportedLocale } from '@matjary/i18n';
import { calculateDiscountPiasters, formatEgp } from '@matjary/money';
import { CORE_THEMES, getThemeById, type ThemeConfig, type ThemeSection } from '@matjary/themes';
import { fetchStoreBootstrap, fetchStoreCatalog } from './api-client';
import {
  DEMO_CATEGORIES,
  DEMO_COLLECTIONS,
  DEMO_NAV_MENU,
  DEMO_PRODUCTS,
  DISCOUNT_RULES,
  getScopedDemoCatalog,
  THEME_STORE_PROFILES,
  type DiscountCodeRule,
  type StoreCategory,
  type StoreCollection,
  type StoreNavItem,
  type StoreProduct,
  type StoreProductVariant,
  type StoreProfile,
} from './demo-catalog';

const CART_STORAGE_KEY = 'matjary_guest_cart_v1';
const LOCALE_STORAGE_KEY = 'matjary_store_locale_v1';
const THEME_STORAGE_KEY = 'matjary_store_theme_v1';
const CONSENT_STORAGE_KEY = 'matjary_pdpl_consent_v1';
const MAINTENANCE_UNLOCK_KEY = 'matjary_maintenance_unlocked_v1';

// 30-day TTL in milliseconds per FR-STF-007
export const CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface CartItem {
  productId: string;
  productSlug: string;
  variantId: string;
  sku: string;
  titleAr: string;
  titleEn: string;
  variantLabelAr: string;
  variantLabelEn: string;
  unitPricePiasters: number;
  compareAtPricePiasters?: number;
  quantity: number;
  maxStock: number;
  imageUrl: string;
}

interface StoredCartEnvelope {
  items: CartItem[];
  discountCode?: string;
  savedAt: number;
  expiresAt: number;
}

export type ConsentStatus = 'unset' | 'accepted' | 'essential_only';

export interface DiscountEvaluation {
  valid: boolean;
  rule?: DiscountCodeRule;
  itemDiscountPiasters: number;
  shippingDiscountPiasters: number;
  messageAr: string;
  messageEn: string;
}

export interface StoreContextValue {
  locale: SupportedLocale;
  dir: 'rtl' | 'ltr';
  setLocale: (next: SupportedLocale) => void;
  toggleLocale: () => void;

  activeTheme: ThemeConfig;
  setThemeById: (themeId: string) => void;
  allThemes: ThemeConfig[];
  storeProfile: StoreProfile;
  buttonRadiusClass: string;

  isMaintenanceMode: boolean;
  isMaintenanceUnlocked: boolean;
  setMaintenanceMode: (enabled: boolean) => void;
  unlockMaintenance: (password: string) => boolean;

  isSuspendedMode: boolean;
  setSuspendedMode: (enabled: boolean) => void;

  products: StoreProduct[];
  categories: StoreCategory[];
  collections: StoreCollection[];
  navMenu: StoreNavItem[];
  catalogSource: 'api' | 'fallback';
  decrementLocalVariantStock: (items: Array<{ variantId: string; quantity: number }>) => void;

  cart: CartItem[];
  cartCount: number;
  cartSubtotalPiasters: number;
  cartExpiresAt: number | null;
  addToCart: (product: StoreProduct, variant: StoreProductVariant, quantity?: number) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;

  appliedDiscountCode: string;
  applyDiscountCode: (rawCode: string) => DiscountEvaluation;
  removeDiscountCode: () => void;
  evaluateDiscount: (rawCode: string, subtotalPiasters: number, shippingPiasters: number) => DiscountEvaluation;

  consentStatus: ConsentStatus;
  setConsentStatus: (status: ConsentStatus) => void;
  trackPixelEvent: (
    eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase',
    payload?: Record<string, unknown>,
  ) => void;
  lastToast: { id: number; textAr: string; textEn: string } | null;
  dismissToast: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function formatVariantOptions(
  variant: StoreProductVariant,
  locale: SupportedLocale,
): string {
  const map = locale === 'ar' ? variant.optionsAr : variant.options;
  const values = Object.values(map).filter(Boolean);
  return values.join(' / ');
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>('ar');
  const [themeId, setThemeIdState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const qTheme = p.get('theme');
      if (qTheme && getThemeById(qTheme)) return qTheme;
      const querySub = p.get('store') || p.get('subdomain') || p.get('tenant');
      const cookieMatch = typeof document !== 'undefined' ? document.cookie.match(/(?:^|;\s*)matjary_store=([^;]+)/) : null;
      const cookieSub = cookieMatch && cookieMatch[1] ? decodeURIComponent(cookieMatch[1]) : null;
      const storedSub = window.localStorage.getItem('matjary_active_subdomain');
      const cleanCookieSub = cookieSub && cookieSub !== 'kitchensoso' ? cookieSub : null;
      const cleanStoredSub = storedSub && storedSub !== 'kitchensoso' ? storedSub : null;
      const sub = (querySub || cleanCookieSub || cleanStoredSub || 'anaka').toLowerCase();
      if (sub === 'kitchensoso') return 'theme-baqala';
      return 'theme-rawnaq';
    }
    return 'theme-rawnaq';
  });
  const [isMaintenanceMode, setMaintenanceMode] = useState<boolean>(false);
  const [isMaintenanceUnlocked, setIsMaintenanceUnlocked] = useState<boolean>(false);
  const [isSuspendedMode, setSuspendedMode] = useState<boolean>(false);

  const [products, setProducts] = useState<StoreProduct[]>(() => getScopedDemoCatalog('anaka').products);
  const [categories, setCategories] = useState<StoreCategory[]>(() => getScopedDemoCatalog('anaka').categories);
  const [navMenu, setNavMenu] = useState<StoreNavItem[]>(DEMO_NAV_MENU);
  const [catalogSource, setCatalogSource] = useState<'api' | 'fallback'>('fallback');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartExpiresAt, setCartExpiresAt] = useState<number | null>(null);
  const [appliedDiscountCode, setAppliedDiscountCode] = useState<string>('');
  const [consentStatus, setConsentStatusState] = useState<ConsentStatus>('unset');
  const [lastToast, setLastToast] = useState<{ id: number; textAr: string; textEn: string } | null>(null);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [customProfile, setCustomProfile] = useState<Partial<StoreProfile> | null>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      const querySub = p.get('store') || p.get('subdomain') || p.get('tenant');
      const cookieMatch = typeof document !== 'undefined' ? document.cookie.match(/(?:^|;\s*)matjary_store=([^;]+)/) : null;
      const cookieSub = cookieMatch && cookieMatch[1] ? decodeURIComponent(cookieMatch[1]) : null;
      const storedSub = window.localStorage.getItem('matjary_active_subdomain');
      const cleanCookieSub = cookieSub && cookieSub !== 'kitchensoso' ? cookieSub : null;
      const cleanStoredSub = storedSub && storedSub !== 'kitchensoso' ? storedSub : null;
      const sub = (querySub || cleanCookieSub || cleanStoredSub || 'anaka').toLowerCase();
      if (sub === 'kitchensoso') {
        return {
          nameAr: 'Kitchen Soso',
          nameEn: 'Kitchen Soso',
          logoLetterAr: 'K',
          logoLetterEn: 'K',
          logoUrl: '/kitchen-soso-logo.svg',
          supportPhone: '01099887766',
          whatsappNumber: '201099887766',
          whatsappDisplay: '0109 988 7766',
          whatsappChatUrl: 'https://wa.me/201099887766',
        };
      }
      if (sub === 'anaka' || sub === 'anaka-eg') {
        return {
          nameAr: 'متجر الأناقة المصرية',
          nameEn: 'Anaka Egyptian Apparel',
          logoLetterAr: 'أ',
          logoLetterEn: 'A',
          logoUrl: '/anaka-logo.svg',
          supportPhone: '01012345678',
          whatsappNumber: '201012345678',
          whatsappDisplay: '0101 234 5678',
          whatsappChatUrl: 'https://wa.me/201012345678',
        };
      }
      if (sub !== 'anaka' && sub !== 'anaka-eg') {
        const initChar = sub.charAt(0).toUpperCase() || 'S';
        const localSettings = (() => {
          try {
            return JSON.parse(window.localStorage.getItem('matjary_store_settings') || '{}');
          } catch {
            return {};
          }
        })();
        const initCod =
          typeof localSettings.customerPaymentSettings?.codEnabled === 'boolean'
            ? localSettings.customerPaymentSettings.codEnabled
            : typeof localSettings.codEnabled === 'boolean'
              ? localSettings.codEnabled
              : false;
        const initCard =
          typeof localSettings.customerPaymentSettings?.onlineCardEnabled === 'boolean'
            ? localSettings.customerPaymentSettings.onlineCardEnabled
            : typeof localSettings.onlineCardEnabled === 'boolean'
              ? localSettings.onlineCardEnabled
              : false;
        const initInstapay =
          typeof localSettings.customerPaymentSettings?.instapayEnabled === 'boolean'
            ? localSettings.customerPaymentSettings.instapayEnabled
            : typeof localSettings.instapayEnabled === 'boolean'
              ? localSettings.instapayEnabled
              : true;
        const initWallet =
          typeof localSettings.customerPaymentSettings?.walletEnabled === 'boolean'
            ? localSettings.customerPaymentSettings.walletEnabled
            : typeof localSettings.walletTransferEnabled === 'boolean'
              ? localSettings.walletTransferEnabled
              : false;
        const initBank =
          typeof localSettings.customerPaymentSettings?.bankTransferEnabled === 'boolean'
            ? localSettings.customerPaymentSettings.bankTransferEnabled
            : typeof localSettings.bankTransferEnabled === 'boolean'
              ? localSettings.bankTransferEnabled
              : false;

        return {
          subdomain: sub,
          nameAr: sub,
          nameEn: sub,
          logoLetterAr: initChar,
          logoLetterEn: initChar,
          logoUrl: '',
          instapayAddress:
            localSettings.customerPaymentSettings?.instapayAddress ||
            localSettings.instapayAddress ||
            localSettings.payoutSettings?.instapayAddress ||
            localSettings.payoutInstapayAddress,
          instapayPhone:
            localSettings.customerPaymentSettings?.instapayPhone ||
            localSettings.instapayPhone ||
            localSettings.payoutSettings?.instapayPhone ||
            localSettings.payoutInstapayPhone,
          instapayName:
            localSettings.customerPaymentSettings?.instapayName ||
            localSettings.instapayName ||
            localSettings.payoutSettings?.instapayName ||
            localSettings.payoutInstapayName,
          instapayInstructionsAr:
            localSettings.customerPaymentSettings?.instapayInstructionsAr ||
            localSettings.instapayInstructionsAr,
          instapayInstructionsEn:
            localSettings.customerPaymentSettings?.instapayInstructionsEn ||
            localSettings.instapayInstructionsEn,
          codEnabled: initCod,
          onlineCardEnabled: initCard,
          instapayEnabled: initInstapay,
          walletTransferEnabled: initWallet,
          bankTransferEnabled: initBank,
        };
      }
    }
    return null;
  });
  const [customSections, setCustomSections] = useState<ThemeSection[] | null>(null);

  // Hydrate URL query flags (?theme=..., ?maintenance=1, ?suspended=1, ?lang=ar|en) & localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);

    // 1. Locale
    const queryLang = params.get('lang');
    const savedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (queryLang === 'ar' || queryLang === 'en') {
      setLocaleState(queryLang);
    } else if (savedLocale === 'ar' || savedLocale === 'en') {
      setLocaleState(savedLocale);
    }

    // 2. Theme preview param (?theme=theme-rawnaq)
    const queryTheme = params.get('theme');
    const hasStoreParam = Boolean(params.get('store') || params.get('subdomain') || params.get('tenant'));
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (queryTheme && getThemeById(queryTheme)) {
      setThemeIdState(queryTheme);
      window.localStorage.setItem(THEME_STORAGE_KEY, queryTheme);
    } else if (!hasStoreParam && savedTheme && getThemeById(savedTheme)) {
      setThemeIdState(savedTheme);
    }

    // 3. Maintenance & Suspended Store gates
    if (params.get('maintenance') === '1' || params.get('maintenance') === 'true') {
      setMaintenanceMode(true);
    }
    if (window.sessionStorage.getItem(MAINTENANCE_UNLOCK_KEY) === '1') {
      setIsMaintenanceUnlocked(true);
    }
    if (params.get('suspended') === '1' || params.get('suspended') === 'true') {
      setSuspendedMode(true);
    }

    // 4. PDPL Cookie / Pixel Consent
    const savedConsent = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (savedConsent === 'accepted' || savedConsent === 'essential_only') {
      setConsentStatusState(savedConsent);
    }

    // 5. Guest Cart with 30-day TTL validation (FR-STF-007)
    try {
      const rawCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart) as StoredCartEnvelope;
        if (parsed && typeof parsed.expiresAt === 'number' && Date.now() <= parsed.expiresAt) {
          if (Array.isArray(parsed.items)) {
            setCart(parsed.items);
          }
          if (parsed.discountCode) {
            setAppliedDiscountCode(parsed.discountCode);
          }
          setCartExpiresAt(parsed.expiresAt);
        } else {
          // Expired past 30 days -> purge cleanly
          window.localStorage.removeItem(CART_STORAGE_KEY);
        }
      }
    } catch {
      // Ignore malformed storage
    }

    setHydrated(true);

    const refreshStoreData = () => {
      // 6. Attempt API catalog fetch with seamless offline fallback
      void fetchStoreCatalog().then((res) => {
        if (res.source === 'api' || (res.products && res.products.length > 0)) {
          setProducts(res.products);
          if (res.categories && res.categories.length > 0) {
            setCategories(res.categories);
          } else if (res.source === 'api') {
            setCategories([]);
          }
          setCatalogSource(res.source);
        }
      });

      // 7. Attempt bootstrap fetch for live store branding (name, logo, WhatsApp, colors, sections)
      void fetchStoreBootstrap().then((bootstrap) => {
        if (bootstrap && (bootstrap.name || bootstrap.nameAr || bootstrap.store?.name)) {
          const rawNameAr = (bootstrap.nameAr || bootstrap.name || bootstrap.store?.name || '').trim();
          const rawNameEn = (bootstrap.nameEn || bootstrap.name || bootstrap.store?.name || rawNameAr).trim();
          const sub = (bootstrap.subdomain || bootstrap.store?.subdomain || 'store').trim().toLowerCase();
          const isDemoSoso = sub === 'kitchensoso';
          const isDemoAnaka = sub === 'anaka' || sub === 'anaka-eg';
          const initialAr = rawNameAr.charAt(0) || 'م';
          const initialEn = (rawNameEn.charAt(0) || initialAr).toUpperCase();
          const tc = bootstrap.themeConfig || bootstrap.store?.themeConfig;

          const rawWa = (bootstrap.whatsappNumber || bootstrap.store?.whatsappNumber || '+201012345678').trim();
          const waDigits = rawWa.replace(/\D/g, '') || '201012345678';
          const waLocal =
            waDigits.startsWith('20') && waDigits.length === 12 ? `0${waDigits.slice(2)}` : rawWa;

          const explicitLogo = bootstrap.logoUrl ?? bootstrap.store?.logoUrl;
          const resolvedLogo = explicitLogo
            ? explicitLogo
            : isDemoSoso
              ? '/kitchen-soso-logo.svg'
              : isDemoAnaka
                ? '/anaka-logo.svg'
                : '';

          const localSettings =
            typeof window !== 'undefined'
              ? (() => {
                  try {
                    return JSON.parse(localStorage.getItem('matjary_store_settings') || '{}');
                  } catch {
                    return {};
                  }
                })()
              : {};

          const resolvedInstapayAddress =
            bootstrap.settings?.customerPaymentSettings?.instapayAddress ||
            bootstrap.settings?.instapayAddress ||
            bootstrap.settings?.payoutSettings?.instapayAddress ||
            localSettings.customerPaymentSettings?.instapayAddress ||
            localSettings.instapayAddress ||
            localSettings.payoutInstapayAddress ||
            `${sub}@instapay`;

          const resolvedInstapayPhone =
            bootstrap.settings?.customerPaymentSettings?.instapayPhone ||
            bootstrap.settings?.payoutSettings?.instapayPhone ||
            localSettings.customerPaymentSettings?.instapayPhone ||
            localSettings.instapayPhone ||
            localSettings.payoutInstapayPhone;

          const resolvedInstapayName =
            bootstrap.settings?.customerPaymentSettings?.instapayName ||
            bootstrap.settings?.payoutSettings?.instapayName ||
            localSettings.customerPaymentSettings?.instapayName ||
            localSettings.instapayName ||
            localSettings.payoutInstapayName;

          const resolvedInstapayInstructionsAr =
            bootstrap.settings?.customerPaymentSettings?.instapayInstructionsAr ||
            localSettings.customerPaymentSettings?.instapayInstructionsAr ||
            localSettings.instapayInstructionsAr;

          const resolvedInstapayInstructionsEn =
            bootstrap.settings?.customerPaymentSettings?.instapayInstructionsEn ||
            localSettings.customerPaymentSettings?.instapayInstructionsEn ||
            localSettings.instapayInstructionsEn;

          const resolvedWalletNumber =
            bootstrap.settings?.customerPaymentSettings?.walletPhoneNumber ||
            bootstrap.settings?.payoutSettings?.walletPhoneNumber ||
            localSettings.customerPaymentSettings?.walletPhoneNumber ||
            localSettings.walletPhoneNumber ||
            localSettings.payoutWalletPhone;

          const resolvedWalletHolder =
            bootstrap.settings?.customerPaymentSettings?.walletHolderName ||
            bootstrap.settings?.payoutSettings?.walletHolderName ||
            localSettings.customerPaymentSettings?.walletHolderName ||
            localSettings.walletHolderName ||
            localSettings.payoutWalletHolderName;

          const resolvedWalletProvider =
            bootstrap.settings?.customerPaymentSettings?.walletProvider ||
            bootstrap.settings?.payoutSettings?.walletProvider ||
            localSettings.customerPaymentSettings?.walletProvider ||
            localSettings.walletProvider ||
            localSettings.payoutWalletProvider;

          const resolvedBankDetailsAr =
            bootstrap.settings?.customerPaymentSettings?.bankInstructionsAr ||
            (bootstrap.settings?.customerPaymentSettings?.bankName && bootstrap.settings?.customerPaymentSettings?.bankIban
              ? `بنك: ${bootstrap.settings.customerPaymentSettings.bankName} — آيبان: ${bootstrap.settings.customerPaymentSettings.bankIban} — باسم: ${bootstrap.settings.customerPaymentSettings.bankAccountHolder || rawNameAr}`
              : undefined) ||
            (bootstrap.settings?.payoutSettings?.bankName && bootstrap.settings?.payoutSettings?.bankIban
              ? `بنك: ${bootstrap.settings.payoutSettings.bankName} — آيبان: ${bootstrap.settings.payoutSettings.bankIban} — باسم: ${bootstrap.settings.payoutSettings.bankAccountHolder || rawNameAr}`
              : undefined) ||
            localSettings.bankInstructionsAr ||
            (localSettings.bankName && localSettings.bankIban
              ? `بنك: ${localSettings.bankName} — آيبان: ${localSettings.bankIban} — باسم: ${localSettings.bankAccountHolder || rawNameAr}`
              : undefined);

          const isDemo = isDemoSoso || isDemoAnaka;

          const resolvedCodEnabled =
            typeof bootstrap.settings?.codEnabled === 'boolean'
              ? bootstrap.settings.codEnabled
              : typeof localSettings.codEnabled === 'boolean'
                ? localSettings.codEnabled
                : isDemo;

          const resolvedCodFeePiasters =
            bootstrap.settings?.codFeePiasters ??
            localSettings.codFeePiasters ??
            (isDemoSoso ? 1000 : 1500);

          const resolvedOnlineCardEnabled =
            typeof bootstrap.settings?.onlineCardEnabled === 'boolean'
              ? bootstrap.settings.onlineCardEnabled
              : typeof bootstrap.settings?.paymobConnected === 'boolean'
                ? bootstrap.settings.paymobConnected
                : typeof localSettings.onlineCardEnabled === 'boolean'
                  ? localSettings.onlineCardEnabled
                  : typeof localSettings.paymobConnected === 'boolean'
                    ? localSettings.paymobConnected
                    : isDemo;

          const resolvedInstapayEnabled =
            typeof bootstrap.settings?.customerPaymentSettings?.instapayEnabled === 'boolean'
              ? bootstrap.settings.customerPaymentSettings.instapayEnabled
              : typeof bootstrap.settings?.instapayEnabled === 'boolean'
                ? bootstrap.settings.instapayEnabled
                : typeof localSettings.customerPaymentSettings?.instapayEnabled === 'boolean'
                  ? localSettings.customerPaymentSettings.instapayEnabled
                  : typeof localSettings.instapayEnabled === 'boolean'
                    ? localSettings.instapayEnabled
                    : true;

          const resolvedInstapayRequireReceipt =
            bootstrap.settings?.customerPaymentSettings?.instapayRequireReceipt ??
            localSettings.instapayRequireReceipt ??
            true;

          const resolvedWalletTransferEnabled =
            typeof bootstrap.settings?.customerPaymentSettings?.walletEnabled === 'boolean'
              ? bootstrap.settings.customerPaymentSettings.walletEnabled
              : typeof bootstrap.settings?.mobileWalletEnabled === 'boolean'
                ? bootstrap.settings.mobileWalletEnabled
                : typeof localSettings.customerPaymentSettings?.walletEnabled === 'boolean'
                  ? localSettings.customerPaymentSettings.walletEnabled
                  : typeof localSettings.walletTransferEnabled === 'boolean'
                    ? localSettings.walletTransferEnabled
                    : isDemo;

          const resolvedWalletRequireReceipt =
            bootstrap.settings?.customerPaymentSettings?.walletRequireReceipt ??
            localSettings.walletRequireReceipt ??
            true;

          const resolvedWalletInstructionsAr =
            bootstrap.settings?.customerPaymentSettings?.walletInstructionsAr ||
            localSettings.walletInstructionsAr;

          const resolvedWalletInstructionsEn =
            bootstrap.settings?.customerPaymentSettings?.walletInstructionsEn ||
            localSettings.walletInstructionsEn;

          const resolvedBankTransferEnabled =
            typeof bootstrap.settings?.customerPaymentSettings?.bankTransferEnabled === 'boolean'
              ? bootstrap.settings.customerPaymentSettings.bankTransferEnabled
              : typeof localSettings.customerPaymentSettings?.bankTransferEnabled === 'boolean'
                ? localSettings.customerPaymentSettings.bankTransferEnabled
                : typeof localSettings.bankTransferEnabled === 'boolean'
                  ? localSettings.bankTransferEnabled
                  : false;

          const resolvedBankName =
            bootstrap.settings?.customerPaymentSettings?.bankName ||
            localSettings.bankName;

          const resolvedBankAccountHolder =
            bootstrap.settings?.customerPaymentSettings?.bankAccountHolder ||
            localSettings.bankAccountHolder;

          const resolvedBankAccountNumber =
            bootstrap.settings?.customerPaymentSettings?.bankAccountNumber ||
            localSettings.bankAccountNumber;

          const resolvedBankIban =
            bootstrap.settings?.customerPaymentSettings?.bankIban ||
            localSettings.bankIban;

          const resolvedBankInstructionsAr =
            bootstrap.settings?.customerPaymentSettings?.bankInstructionsAr ||
            localSettings.bankInstructionsAr;

          const resolvedBankInstructionsEn =
            bootstrap.settings?.customerPaymentSettings?.bankInstructionsEn ||
            localSettings.bankInstructionsEn;

          setCustomProfile({
            id: bootstrap.id || bootstrap.store?.id || `store-${sub}`,
            subdomain: sub,
            nameAr: rawNameAr,
            nameEn: rawNameEn,
            taglineAr:
              isDemoSoso || isDemoAnaka
                ? undefined
                : `مرحباً بكم في ${rawNameAr} — تسوق أفضل المنتجات الأصلية مع توصيل سريع لجميع الـ ٢٧ محافظة والدفع عند الاستلام`,
            taglineEn:
              isDemoSoso || isDemoAnaka
                ? undefined
                : `Welcome to ${rawNameEn} — Shop authentic products with fast delivery across all 27 Egyptian governorates and Cash on Delivery`,
            logoLetterAr: initialAr,
            logoLetterEn: initialEn,
            logoUrl: resolvedLogo,
            whatsappNumber: waDigits,
            whatsappDisplay: waLocal,
            supportPhone: bootstrap.contactPhone || waLocal,
            supportEmail: bootstrap.contactEmail || `support@${sub}.matjary.com`,
            addressAr:
              bootstrap.address ||
              (isDemoSoso || isDemoAnaka ? undefined : 'مصر — شحن وتوصيل سريع لجميع المحافظات الـ ٢٧'),
            addressEn:
              bootstrap.address ||
              (isDemoSoso || isDemoAnaka ? undefined : 'Egypt — Fast Nationwide Delivery Across All 27 Governorates'),
            instapayAddress: resolvedInstapayAddress,
            instapayPhone: resolvedInstapayPhone,
            instapayName: resolvedInstapayName,
            instapayEnabled: resolvedInstapayEnabled,
            instapayRequireReceipt: resolvedInstapayRequireReceipt,
            instapayInstructionsAr: resolvedInstapayInstructionsAr,
            instapayInstructionsEn: resolvedInstapayInstructionsEn,
            walletNumber: resolvedWalletNumber,
            walletHolderName: resolvedWalletHolder,
            walletProvider: resolvedWalletProvider,
            walletTransferEnabled: resolvedWalletTransferEnabled,
            walletRequireReceipt: resolvedWalletRequireReceipt,
            walletInstructionsAr: resolvedWalletInstructionsAr,
            walletInstructionsEn: resolvedWalletInstructionsEn,
            bankTransferEnabled: resolvedBankTransferEnabled,
            bankName: resolvedBankName,
            bankAccountHolder: resolvedBankAccountHolder,
            bankAccountNumber: resolvedBankAccountNumber,
            bankIban: resolvedBankIban,
            bankInstructionsAr: resolvedBankInstructionsAr,
            bankInstructionsEn: resolvedBankInstructionsEn,
            codEnabled: resolvedCodEnabled,
            codFeePiasters: resolvedCodFeePiasters,
            onlineCardEnabled: resolvedOnlineCardEnabled,
            ...(resolvedBankDetailsAr ? { bankDetailsAr: resolvedBankDetailsAr } : {}),
            whatsappGreetingAr: `مرحباً ${rawNameAr}، أود الاستفسار عن المنتجات المتاحة.`,
            whatsappGreetingEn: `Hello ${rawNameEn}, I would like to inquire about your products.`,
            whatsappChatUrl:
              bootstrap.whatsappChatUrl ||
              bootstrap.store?.whatsappChatUrl ||
              `https://wa.me/${waDigits}?text=${encodeURIComponent(`مرحباً ${rawNameAr}، لدي استفسار`)}`,
            primaryColor: tc?.primaryColor,
            accentColor: tc?.accentColor,
          });

          if (tc?.themeId && getThemeById(tc.themeId)) {
            setThemeIdState(tc.themeId);
          }

          if (Array.isArray(tc?.sections) && tc.sections.length > 0) {
            setCustomSections(tc.sections);
          }

          const headerLinks = bootstrap.navigationMenus?.header || bootstrap.store?.navigationMenus?.header;
          if (Array.isArray(headerLinks) && headerLinks.length > 0 && !isDemoAnaka && !isDemoSoso) {
            setNavMenu(
              headerLinks.map((lnk: any) => ({
                labelAr: lnk.labelAr || lnk.labelEn || 'رابط',
                labelEn: lnk.labelEn || lnk.labelAr || 'Link',
                url: lnk.url || '/',
                children: Array.isArray(lnk.children)
                  ? lnk.children.map((ch: any) => ({
                      labelAr: ch.labelAr || ch.labelEn || '',
                      labelEn: ch.labelEn || ch.labelAr || '',
                      url: ch.url || '/',
                    }))
                  : undefined,
              })),
            );
          }

          if (Array.isArray(bootstrap.categories) && bootstrap.categories.length > 0 && !isDemoAnaka && !isDemoSoso) {
            setCategories(
              bootstrap.categories.map((cat: any) => ({
                id: cat.id,
                slug: cat.slug,
                nameAr: cat.nameAr,
                nameEn: cat.nameEn || cat.nameAr,
                descriptionAr: cat.seoDescription || '',
                descriptionEn: cat.seoDescription || '',
                icon: '🛍️',
                industry: bootstrap.category || 'fashion',
                accentHex: tc?.primaryColor || '#059669',
              })),
            );
          }
        }
      });
    };

    refreshStoreData();
    window.addEventListener('focus', refreshStoreData);
    const interval = setInterval(refreshStoreData, 15000);
    return () => {
      window.removeEventListener('focus', refreshStoreData);
      clearInterval(interval);
    };
  }, []);

  // Persist cart with refreshed 30-day TTL whenever items or discountCode change
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    try {
      if (cart.length === 0 && !appliedDiscountCode) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
        setCartExpiresAt(null);
        return;
      }
      const now = Date.now();
      const expiresAt = now + CART_TTL_MS;
      const envelope: StoredCartEnvelope = {
        items: cart,
        discountCode: appliedDiscountCode || undefined,
        savedAt: now,
        expiresAt,
      };
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(envelope));
      setCartExpiresAt(expiresAt);
    } catch {
      // Ignore storage quota issues
    }
  }, [cart, appliedDiscountCode, hydrated]);

  const activeTheme = useMemo<ThemeConfig>(() => {
    const base = getThemeById(themeId) ?? CORE_THEMES[0];
    const sections = customSections && customSections.length > 0 ? customSections : base.sections;
    return {
      ...base,
      defaultPrimaryColor: customProfile?.primaryColor || base.defaultPrimaryColor,
      defaultAccentColor: customProfile?.accentColor || base.defaultAccentColor,
      sections,
    };
  }, [themeId, customProfile, customSections]);

  const storeProfile = useMemo<StoreProfile>(() => {
    const base = THEME_STORE_PROFILES[activeTheme.id] ?? THEME_STORE_PROFILES['theme-rawnaq'];
    if (!customProfile) return base;
    const isDemoStore = customProfile.subdomain === 'anaka' || customProfile.subdomain === 'kitchensoso';
    return {
      ...base,
      ...customProfile,
      id: customProfile.id || base.id,
      subdomain: customProfile.subdomain || base.subdomain,
      nameAr: customProfile.nameAr || base.nameAr,
      nameEn: customProfile.nameEn || base.nameEn,
      taglineAr: customProfile.taglineAr || base.taglineAr,
      taglineEn: customProfile.taglineEn || base.taglineEn,
      logoLetterAr: customProfile.logoLetterAr || base.logoLetterAr,
      logoLetterEn: customProfile.logoLetterEn || base.logoLetterEn,
      logoUrl: 'logoUrl' in customProfile ? (customProfile.logoUrl || undefined) : base.logoUrl,
      whatsappNumber: customProfile.whatsappNumber || base.whatsappNumber,
      whatsappDisplay: customProfile.whatsappDisplay || base.whatsappDisplay,
      whatsappGreetingAr: customProfile.whatsappGreetingAr || base.whatsappGreetingAr,
      whatsappGreetingEn: customProfile.whatsappGreetingEn || base.whatsappGreetingEn,
      supportPhone: customProfile.supportPhone || base.supportPhone,
      supportEmail: customProfile.supportEmail || base.supportEmail,
      addressAr: customProfile.addressAr || base.addressAr,
      addressEn: customProfile.addressEn || base.addressEn,
      instapayAddress:
        customProfile.instapayAddress ||
        (isDemoStore ? base.instapayAddress : (customProfile.subdomain ? `${customProfile.subdomain}@instapay` : 'store@instapay')),
      instapayPhone: customProfile.instapayPhone,
      instapayName: customProfile.instapayName,
      instapayEnabled: customProfile.instapayEnabled ?? (isDemoStore ? true : false),
      instapayRequireReceipt: customProfile.instapayRequireReceipt ?? true,
      instapayInstructionsAr: customProfile.instapayInstructionsAr ?? (isDemoStore ? base.instapayInstructionsAr : ''),
      instapayInstructionsEn: customProfile.instapayInstructionsEn ?? (isDemoStore ? base.instapayInstructionsEn : ''),
      walletNumber: customProfile.walletNumber,
      walletHolderName: customProfile.walletHolderName,
      walletProvider: customProfile.walletProvider,
      walletTransferEnabled: customProfile.walletTransferEnabled ?? (isDemoStore ? true : false),
      walletRequireReceipt: customProfile.walletRequireReceipt ?? true,
      walletInstructionsAr: customProfile.walletInstructionsAr ?? '',
      walletInstructionsEn: customProfile.walletInstructionsEn ?? '',
      bankTransferEnabled: customProfile.bankTransferEnabled ?? false,
      bankName: customProfile.bankName,
      bankAccountHolder: customProfile.bankAccountHolder,
      bankAccountNumber: customProfile.bankAccountNumber,
      bankIban: customProfile.bankIban,
      bankInstructionsAr: customProfile.bankInstructionsAr ?? '',
      bankInstructionsEn: customProfile.bankInstructionsEn ?? '',
      codEnabled: customProfile.codEnabled ?? (isDemoStore ? true : false),
      codFeePiasters: customProfile.codFeePiasters ?? (isDemoStore ? 1500 : 0),
      onlineCardEnabled: customProfile.onlineCardEnabled ?? (isDemoStore ? true : false),
      bankDetailsAr: customProfile.bankDetailsAr ?? (isDemoStore ? base.bankDetailsAr : ''),
      bankDetailsEn: customProfile.bankDetailsEn ?? (isDemoStore ? base.bankDetailsEn : ''),
      whatsappChatUrl: customProfile.whatsappChatUrl || base.whatsappChatUrl,
    };
  }, [activeTheme.id, customProfile]);

  const dir = getLocaleDirection(locale);

  // Sync <html lang dir> and theme CSS custom properties dynamically (FR-STF-001, FR-STB-002)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    document.documentElement.style.setProperty('--theme-primary', activeTheme.defaultPrimaryColor);
    document.documentElement.style.setProperty('--theme-accent', activeTheme.defaultAccentColor);
  }, [locale, dir, activeTheme]);

  const setLocale = useCallback((next: SupportedLocale) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'ar' ? 'en' : 'ar');
  }, [locale, setLocale]);

  const setThemeById = useCallback((nextId: string) => {
    if (!getThemeById(nextId)) return;
    setThemeIdState(nextId);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextId);
      const url = new URL(window.location.href);
      url.searchParams.set('theme', nextId);
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const unlockMaintenance = useCallback(
    (password: string): boolean => {
      const trimmed = password.trim();
      if (trimmed === storeProfile.maintenancePassword || trimmed.toLowerCase() === 'matjary') {
        setIsMaintenanceUnlocked(true);
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(MAINTENANCE_UNLOCK_KEY, '1');
        }
        return true;
      }
      return false;
    },
    [storeProfile.maintenancePassword],
  );

  const setConsentStatus = useCallback((status: ConsentStatus) => {
    setConsentStatusState(status);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
    }
  }, []);

  const trackPixelEvent = useCallback(
    (
      eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase',
      payload?: Record<string, unknown>,
    ) => {
      // Strictly gate marketing pixels behind PDPL user consent (FR-STF-014, FR-MKT-004)
      if (consentStatus !== 'accepted' || typeof window === 'undefined') return;
      const win = window as unknown as Record<string, unknown>;
      const eventLog = Array.isArray(win.__MATJARY_PIXEL_EVENTS__)
        ? (win.__MATJARY_PIXEL_EVENTS__ as unknown[])
        : [];
      eventLog.push({
        eventName,
        pixels: storeProfile.pixels,
        timestamp: new Date().toISOString(),
        payload,
      });
      win.__MATJARY_PIXEL_EVENTS__ = eventLog;
    },
    [consentStatus, storeProfile.pixels],
  );

  const showToast = useCallback((textAr: string, textEn: string) => {
    const id = Date.now();
    setLastToast({ id, textAr, textEn });
  }, []);

  useEffect(() => {
    if (!lastToast) return;
    const timer = setTimeout(() => {
      setLastToast((curr) => (curr?.id === lastToast.id ? null : curr));
    }, 3200);
    return () => clearTimeout(timer);
  }, [lastToast]);

  const dismissToast = useCallback(() => setLastToast(null), []);

  const addToCart = useCallback(
    (product: StoreProduct, variant: StoreProductVariant, quantity = 1) => {
      if (variant.trackInventory && !variant.allowBackorder && variant.stockQty <= 0) {
        return;
      }
      const safeQty = Math.max(1, quantity);
      const maxStock = variant.trackInventory && !variant.allowBackorder ? variant.stockQty : 99;
      const labelAr = formatVariantOptions(variant, 'ar');
      const labelEn = formatVariantOptions(variant, 'en');

      setCart((prev) => {
        const idx = prev.findIndex((item) => item.variantId === variant.id);
        if (idx >= 0) {
          const updated = [...prev];
          const existing = updated[idx];
          updated[idx] = {
            ...existing,
            quantity: Math.min(maxStock, existing.quantity + safeQty),
            unitPricePiasters: variant.pricePiasters,
            maxStock,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            productSlug: product.slug,
            variantId: variant.id,
            sku: variant.sku,
            titleAr: product.titleAr,
            titleEn: product.titleEn,
            variantLabelAr: labelAr,
            variantLabelEn: labelEn,
            unitPricePiasters: variant.pricePiasters,
            compareAtPricePiasters: variant.compareAtPricePiasters,
            quantity: Math.min(maxStock, safeQty),
            maxStock,
            imageUrl: variant.imageUrl ?? product.images[0]?.url ?? '',
          },
        ];
      });

      trackPixelEvent('AddToCart', {
        content_ids: [variant.sku],
        content_name: product.titleEn,
        value: variant.pricePiasters / 100,
        currency: 'EGP',
        quantity: safeQty,
      });

      showToast(
        `تمت إضافة "${product.titleAr}" إلى السلة بنجاح`,
        `Added "${product.titleEn}" to your cart`,
      );
    },
    [showToast, trackPixelEvent],
  );

  const updateCartQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: Math.min(item.maxStock, Math.max(1, quantity)) }
          : item,
      ),
    );
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedDiscountCode('');
  }, []);

  const decrementLocalVariantStock = useCallback(
    (orderedItems: Array<{ variantId: string; quantity: number }>) => {
      setProducts((prev) =>
        prev.map((prod) => ({
          ...prod,
          variants: prod.variants.map((v) => {
            const match = orderedItems.find((oi) => oi.variantId === v.id);
            if (!match || !v.trackInventory) return v;
            return {
              ...v,
              stockQty: Math.max(0, v.stockQty - match.quantity),
            };
          }),
        })),
      );
    },
    [],
  );

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart],
  );

  const cartSubtotalPiasters = useMemo(
    () => cart.reduce((acc, item) => acc + item.unitPricePiasters * item.quantity, 0),
    [cart],
  );

  const evaluateDiscount = useCallback(
    (rawCode: string, subtotalPiasters: number, shippingPiasters: number): DiscountEvaluation => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        return {
          valid: false,
          itemDiscountPiasters: 0,
          shippingDiscountPiasters: 0,
          messageAr: 'يرجى إدخال كود الخصم',
          messageEn: 'Please enter a discount code',
        };
      }

      const rule = DISCOUNT_RULES.find((r) => r.code === normalized);
      if (!rule) {
        return {
          valid: false,
          itemDiscountPiasters: 0,
          shippingDiscountPiasters: 0,
          messageAr: 'كود الخصم غير صحيح. جرّب WELCOME10 أو FREESHIP أو EGP50',
          messageEn: 'Invalid discount code. Try WELCOME10, FREESHIP, or EGP50',
        };
      }

      if (subtotalPiasters < rule.minOrderPiasters) {
        const minAr = formatEgp(rule.minOrderPiasters, 'ar');
        const minEn = formatEgp(rule.minOrderPiasters, 'en');
        return {
          valid: false,
          rule,
          itemDiscountPiasters: 0,
          shippingDiscountPiasters: 0,
          messageAr: `الحد الأدنى لتفعيل كود ${rule.code} هو ${minAr}`,
          messageEn: `Minimum order of ${minEn} required for code ${rule.code}`,
        };
      }

      const { itemDiscountPiasters, shippingDiscountPiasters } = calculateDiscountPiasters(
        subtotalPiasters,
        shippingPiasters,
        rule.type,
        rule.value,
      );

      return {
        valid: true,
        rule,
        itemDiscountPiasters,
        shippingDiscountPiasters,
        messageAr: `تم تطبيق الكود (${rule.code}): ${rule.titleAr}`,
        messageEn: `Applied (${rule.code}): ${rule.titleEn}`,
      };
    },
    [],
  );

  const applyDiscountCode = useCallback(
    (rawCode: string): DiscountEvaluation => {
      const evaluation = evaluateDiscount(rawCode, cartSubtotalPiasters, 4500);
      if (evaluation.valid && evaluation.rule) {
        setAppliedDiscountCode(evaluation.rule.code);
      }
      return evaluation;
    },
    [cartSubtotalPiasters, evaluateDiscount],
  );

  const removeDiscountCode = useCallback(() => {
    setAppliedDiscountCode('');
  }, []);

  const buttonRadiusClass = useMemo(() => {
    if (activeTheme.defaultButtonStyle === 'pill') return 'rounded-full';
    if (activeTheme.defaultButtonStyle === 'sharp') return 'rounded-none';
    return 'rounded-xl';
  }, [activeTheme.defaultButtonStyle]);

  const value = useMemo<StoreContextValue>(
    () => ({
      locale,
      dir,
      setLocale,
      toggleLocale,
      activeTheme,
      setThemeById,
      allThemes: CORE_THEMES,
      storeProfile,
      buttonRadiusClass,
      isMaintenanceMode,
      isMaintenanceUnlocked,
      setMaintenanceMode,
      unlockMaintenance,
      isSuspendedMode,
      setSuspendedMode,
      products,
      categories,
      collections: DEMO_COLLECTIONS,
      navMenu,
      catalogSource,
      decrementLocalVariantStock,
      cart,
      cartCount,
      cartSubtotalPiasters,
      cartExpiresAt,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      appliedDiscountCode,
      applyDiscountCode,
      removeDiscountCode,
      evaluateDiscount,
      consentStatus,
      setConsentStatus,
      trackPixelEvent,
      lastToast,
      dismissToast,
    }),
    [
      locale,
      dir,
      setLocale,
      toggleLocale,
      activeTheme,
      setThemeById,
      storeProfile,
      buttonRadiusClass,
      isMaintenanceMode,
      isMaintenanceUnlocked,
      unlockMaintenance,
      isSuspendedMode,
      products,
      categories,
      navMenu,
      catalogSource,
      decrementLocalVariantStock,
      cart,
      cartCount,
      cartSubtotalPiasters,
      cartExpiresAt,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      appliedDiscountCode,
      applyDiscountCode,
      removeDiscountCode,
      evaluateDiscount,
      consentStatus,
      setConsentStatus,
      trackPixelEvent,
      lastToast,
      dismissToast,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
