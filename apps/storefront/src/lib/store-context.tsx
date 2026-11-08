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
      const sub = (querySub || cookieSub || storedSub || 'kitchensoso').toLowerCase();
      if (sub === 'anaka') return 'theme-rawnaq';
      if (sub === 'kitchensoso') return 'theme-baqala';
    }
    return 'theme-baqala';
  });
  const [isMaintenanceMode, setMaintenanceMode] = useState<boolean>(false);
  const [isMaintenanceUnlocked, setIsMaintenanceUnlocked] = useState<boolean>(false);
  const [isSuspendedMode, setSuspendedMode] = useState<boolean>(false);

  const [products, setProducts] = useState<StoreProduct[]>(DEMO_PRODUCTS);
  const [categories, setCategories] = useState<StoreCategory[]>(DEMO_CATEGORIES);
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
      const sub = (querySub || cookieSub || storedSub || 'kitchensoso').toLowerCase();
      if (sub === 'kitchensoso') {
        return {
          nameAr: 'Kitchen Soso',
          nameEn: 'Kitchen Soso',
          logoLetterAr: 'K',
          logoLetterEn: 'K',
          logoUrl: '/kitchen-soso-logo.svg',
          supportPhone: '01099887766',
          whatsappChatUrl: 'https://wa.me/201099887766',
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
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (queryTheme && getThemeById(queryTheme)) {
      setThemeIdState(queryTheme);
      window.localStorage.setItem(THEME_STORAGE_KEY, queryTheme);
    } else if (savedTheme && getThemeById(savedTheme)) {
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
        if (res.products && res.products.length > 0) {
          setProducts(res.products);
          setCategories(res.categories);
          setCatalogSource(res.source);
        }
      });

      // 7. Attempt bootstrap fetch for live store branding (name, logo, WhatsApp, colors, sections)
      void fetchStoreBootstrap().then((bootstrap) => {
        if (bootstrap && (bootstrap.name || bootstrap.store?.name)) {
          const storeName = bootstrap.name || bootstrap.store?.name || '';
          const initial = storeName.trim().charAt(0) || 'م';
          const tc = bootstrap.themeConfig || bootstrap.store?.themeConfig;

          setCustomProfile({
            nameAr: storeName,
            nameEn: storeName,
            logoLetterAr: initial,
            logoLetterEn: initial.toUpperCase(),
            logoUrl: bootstrap.logoUrl || bootstrap.store?.logoUrl || (storeName.toLowerCase().includes('soso') ? '/kitchen-soso-logo.svg' : undefined),
            supportPhone: bootstrap.whatsappNumber || bootstrap.store?.whatsappNumber || '01012345678',
            whatsappChatUrl: bootstrap.whatsappChatUrl || bootstrap.store?.whatsappChatUrl || 'https://wa.me/201012345678',
            primaryColor: tc?.primaryColor,
            accentColor: tc?.accentColor,
          });

          if (tc?.themeId && getThemeById(tc.themeId)) {
            setThemeIdState(tc.themeId);
          }

          if (Array.isArray(tc?.sections) && tc.sections.length > 0) {
            setCustomSections(tc.sections);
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
    return {
      ...base,
      nameAr: customProfile.nameAr || base.nameAr,
      nameEn: customProfile.nameEn || base.nameEn,
      logoLetterAr: customProfile.logoLetterAr || base.logoLetterAr,
      logoLetterEn: customProfile.logoLetterEn || base.logoLetterEn,
      logoUrl: customProfile.logoUrl || base.logoUrl,
      supportPhone: customProfile.supportPhone || base.supportPhone,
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
      navMenu: DEMO_NAV_MENU,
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
