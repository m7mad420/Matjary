'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { StoreProvider, useStore } from '@/lib/store-context';
import { StoreHeader } from './StoreHeader';
import { StoreFooter } from './StoreFooter';
import { FloatingWhatsAppButton } from './FloatingWhatsAppButton';
import { CookieConsentBanner } from './CookieConsentBanner';

function StorefrontInnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    locale,
    toggleLocale,
    activeTheme,
    storeProfile,
    buttonRadiusClass,
    isMaintenanceMode,
    isMaintenanceUnlocked,
    setMaintenanceMode,
    unlockMaintenance,
    isSuspendedMode,
    setSuspendedMode,
    lastToast,
    dismissToast,
  } = useStore();

  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const isAr = locale === 'ar';

  // Dynamic Browser Tab Title synchronized with the business name and route (FR-STF-001)
  useEffect(() => {
    if (typeof document === 'undefined') return;

    // Do not override marketing funnels (/agency, /platform, /studio)
    if (
      pathname?.startsWith('/platform') ||
      pathname?.startsWith('/agency') ||
      pathname?.startsWith('/studio')
    ) {
      return;
    }

    const businessName = isAr
      ? (storeProfile.nameAr || storeProfile.nameEn || 'متجري')
      : (storeProfile.nameEn || storeProfile.nameAr || 'Matjary');

    const businessSubtitle = isAr
      ? (storeProfile.nameEn && storeProfile.nameEn !== storeProfile.nameAr
          ? storeProfile.nameEn
          : (storeProfile.taglineAr || 'متجر معتمد'))
      : (storeProfile.taglineEn || 'Official Store');

    let pageTitle = '';

    if (pathname === '/' || !pathname) {
      pageTitle = `${businessName} | ${businessSubtitle} — Powered by Matjary`;
    } else if (pathname === '/products') {
      pageTitle = `${isAr ? 'جميع المنتجات' : 'All Products'} | ${businessName}`;
    } else if (pathname === '/cart') {
      pageTitle = `${isAr ? 'سلة المشتريات' : 'Shopping Cart'} | ${businessName}`;
    } else if (pathname === '/checkout') {
      pageTitle = `${isAr ? 'إتمام الطلب والدفع' : 'Checkout'} | ${businessName}`;
    } else if (pathname === '/track') {
      pageTitle = `${isAr ? 'تتبع حالة طلبك' : 'Track Order'} | ${businessName}`;
    } else if (pathname === '/search') {
      pageTitle = `${isAr ? 'البحث في المنتجات' : 'Search Products'} | ${businessName}`;
    } else if (pathname.startsWith('/pages/about')) {
      pageTitle = `${isAr ? 'من نحن' : 'About Us'} | ${businessName}`;
    } else if (pathname.startsWith('/pages/return-policy')) {
      pageTitle = `${isAr ? 'سياسة الاستبدال والاسترجاع' : 'Return Policy'} | ${businessName}`;
    } else if (pathname.startsWith('/pages/privacy-policy')) {
      pageTitle = `${isAr ? 'سياسة الخصوصية وحماية البيانات' : 'Privacy Policy'} | ${businessName}`;
    } else if (pathname.startsWith('/pages/shipping-policy')) {
      pageTitle = `${isAr ? 'سياسة الشحن والتوصيل' : 'Shipping Policy'} | ${businessName}`;
    } else if (pathname.startsWith('/pages/terms-of-service')) {
      pageTitle = `${isAr ? 'الشروط والأحكام' : 'Terms of Service'} | ${businessName}`;
    } else if (pathname.startsWith('/collections/')) {
      pageTitle = `${isAr ? 'التشكيلات' : 'Collections'} | ${businessName}`;
    } else if (pathname.startsWith('/products/')) {
      pageTitle = `${isAr ? 'تفاصيل المنتج' : 'Product Details'} | ${businessName}`;
    } else {
      pageTitle = `${businessName} — Powered by Matjary`;
    }

    document.title = pageTitle;
  }, [
    pathname,
    locale,
    isAr,
    storeProfile.nameAr,
    storeProfile.nameEn,
    storeProfile.taglineAr,
    storeProfile.taglineEn,
  ]);

  // Standalone Public SaaS Marketing & Agency Funnels (/platform, /agency, /studio)
  if (
    pathname?.startsWith('/platform') ||
    pathname?.startsWith('/agency') ||
    pathname?.startsWith('/studio')
  ) {
    return (
      <>
        <main id="main-content">{children}</main>
        <CookieConsentBanner />
      </>
    );
  }

  // 1. Suspended Store Screen (?suspended=1, FR-SUB-006)
  // Clean shopper-safe screen without leaking billing failure details
  if (isSuspendedMode) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-3xl mb-5">
            ⏸️
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
            {isAr ? 'المتجر غير متاح مؤقتاً' : 'Store Temporarily Unavailable'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            {isAr
              ? `متجر "${storeProfile.nameAr}" متوقف مؤقتاً في الوقت الحالي. يرجى المحاولة لاحقاً أو التواصل مباشرة مع خدمة عملاء المتجر عبر واتساب.`
              : `"${storeProfile.nameEn}" is temporarily offline right now. Please check back shortly or contact the store directly via WhatsApp.`}
          </p>

          <div className="space-y-2.5">
            <a
              href={`https://wa.me/${storeProfile.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-5 bg-[#25D366] text-white font-bold text-sm ${buttonRadiusClass}`}
            >
              💬 {isAr ? 'تواصل مع المتجر عبر واتساب' : 'Contact Store on WhatsApp'}
            </a>

            <button
              type="button"
              onClick={() => {
                setSuspendedMode(false);
                if (typeof window !== 'undefined') {
                  const url = new URL(window.location.href);
                  url.searchParams.delete('suspended');
                  window.history.replaceState({}, '', url.toString());
                }
              }}
              className={`w-full min-h-[48px] px-5 border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs ${buttonRadiusClass}`}
            >
              {isAr ? '↩ العودة لمعاينة المتجر النشط' : '↩ Exit Suspended Preview'}
            </button>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>{isAr ? 'هل أنت مالك المتجر؟ راجع لوحة التحكم' : 'Store owner? Check Merchant Dashboard'}</span>
            <button type="button" onClick={toggleLocale} className="font-bold text-slate-700 underline">
              {isAr ? 'English' : 'العربية'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Maintenance / Password-Protected Pre-Launch Mode Gate (?maintenance=1, FR-ONB-014)
  if (isMaintenanceMode && !isMaintenanceUnlocked) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800 border border-slate-700 rounded-3xl p-8 shadow-2xl text-center">
          {storeProfile.logoUrl ? (
            <div
              className={`w-14 h-14 mx-auto ${buttonRadiusClass} bg-white border border-slate-700/80 flex items-center justify-center overflow-hidden mb-4 shadow-lg`}
            >
              <img
                src={storeProfile.logoUrl}
                alt={isAr ? storeProfile.nameAr : storeProfile.nameEn}
                className="w-full h-full object-contain p-1"
              />
            </div>
          ) : (
            <div
              className={`w-14 h-14 mx-auto ${buttonRadiusClass} text-white flex items-center justify-center font-extrabold text-2xl mb-4 shadow-lg`}
              style={{ backgroundColor: activeTheme.defaultAccentColor }}
            >
              {isAr ? storeProfile.logoLetterAr : storeProfile.logoLetterEn}
            </div>
          )}

          <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold mb-3">
            🔒 {isAr ? 'قريباً — وضع المعاينة المحمي بكلمة مرور' : 'Coming Soon — Password Protected'}
          </span>

          <h1 className="text-2xl font-extrabold mb-2">
            {isAr ? storeProfile.nameAr : storeProfile.nameEn}
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed mb-6">
            {isAr ? storeProfile.maintenanceMessageAr : storeProfile.maintenanceMessageEn}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok = unlockMaintenance(passwordInput);
              setPasswordError(!ok);
            }}
            className="space-y-3 text-start"
          >
            <label htmlFor="maintenance-pwd" className="block text-xs font-bold text-slate-300">
              {isAr
                ? 'كلمة مرور الدخول المبكر (للتجربة استخدم: 1234)'
                : 'Store Preview Password (demo password: 1234)'}
            </label>
            <input
              id="maintenance-pwd"
              type="password"
              required
              value={passwordInput}
              onChange={(e) => {
                setPasswordInput(e.target.value);
                setPasswordError(false);
              }}
              placeholder={isAr ? 'أدخل كلمة المرور (1234)' : 'Enter password (1234)'}
              className={`w-full min-h-[48px] px-4 bg-slate-900 border border-slate-600 text-white text-sm ${buttonRadiusClass}`}
            />
            {passwordError && (
              <p role="alert" className="text-xs text-rose-400 font-semibold">
                {isAr
                  ? 'كلمة المرور غير صحيحة. جرّب 1234 أو matjary'
                  : 'Incorrect password. Try 1234 or matjary'}
              </p>
            )}

            <button
              type="submit"
              className={`w-full min-h-[48px] font-extrabold text-sm text-white shadow-md hover:opacity-95 ${buttonRadiusClass}`}
              style={{ backgroundColor: activeTheme.defaultAccentColor }}
            >
              {isAr ? 'فتح المتجر للمعاينة' : 'Enter Store'}
            </button>
          </form>

          <div className="mt-4 space-y-2">
            <a
              href={`https://wa.me/${storeProfile.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] text-xs font-bold text-emerald-400 hover:underline"
            >
              💬 {isAr ? 'تواصل معنا عبر واتساب' : 'Chat with us on WhatsApp'}
            </a>

            <div>
              <button
                type="button"
                onClick={() => {
                  setMaintenanceMode(false);
                  if (typeof window !== 'undefined') {
                    const url = new URL(window.location.href);
                    url.searchParams.delete('maintenance');
                    window.history.replaceState({}, '', url.toString());
                  }
                }}
                className="text-xs text-slate-400 hover:text-white underline"
              >
                {isAr ? 'إغلاق معاينة وضع الصيانة' : 'Exit Maintenance Mode Preview'}
              </button>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-700 flex items-center justify-between text-xs text-slate-400">
            <span>Powered by Matjary</span>
            <button type="button" onClick={toggleLocale} className="font-bold text-white underline">
              {isAr ? 'English' : 'العربية'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <StoreHeader />

      {/* Live Add-to-Cart Toast Banner */}
      {lastToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-24 end-4 z-50 max-w-sm bg-slate-900 text-white px-4 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3"
        >
          <span className="text-emerald-400 text-lg" aria-hidden="true">
            ✓
          </span>
          <div className="flex-1 text-xs sm:text-sm font-semibold text-start">
            {isAr ? lastToast.textAr : lastToast.textEn}
          </div>
          <Link
            href="/cart"
            onClick={dismissToast}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-xs shrink-0"
          >
            {isAr ? 'عرض السلة' : 'View Cart'}
          </Link>
        </div>
      )}

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <StoreFooter />
      <FloatingWhatsAppButton />
      <CookieConsentBanner />
    </div>
  );
}

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <StorefrontInnerShell>{children}</StorefrontInnerShell>
    </StoreProvider>
  );
}
