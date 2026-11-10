'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatEgp } from '@matjary/money';
import { useStore } from '@/lib/store-context';

export function StoreHeader() {
  const router = useRouter();
  const {
    locale,
    toggleLocale,
    activeTheme,
    setThemeById,
    allThemes,
    storeProfile,
    navMenu,
    cartCount,
    buttonRadiusClass,
    setMaintenanceMode,
    setSuspendedMode,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdownIdx, setOpenDropdownIdx] = useState<number | null>(null);
  const [expandedMobileIdx, setExpandedMobileIdx] = useState<number | null>(0);
  const [logoFailed, setLogoFailed] = useState(false);

  const isAr = locale === 'ar';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    setMobileMenuOpen(false);
  };

  const freeShipText = formatEgp(storeProfile.freeShippingThresholdPiasters, locale);

  const searchPlaceholder = React.useMemo(() => {
    const ind = activeTheme?.industry;
    const nameEn = storeProfile.nameEn || '';
    const nameAr = storeProfile.nameAr || '';
    const isFood =
      ind === 'grocery' ||
      /food|kitchen|طعام|مأكولات|أكل|مطعم|وجبات|حلويات/i.test(nameEn) ||
      /food|kitchen|طعام|مأكولات|أكل|مطعم|وجبات|حلويات/i.test(nameAr);
    if (isFood) {
      return isAr
        ? 'ابحث عن وجبة أو منتج (مثال: قهوة، عسل، حلويات، وجبة)...'
        : 'Search food & items (e.g. coffee, honey, sweets, meals)...';
    }
    if (ind === 'electronics') {
      return isAr
        ? 'ابحث عن جهاز أو ملحق (مثال: سماعة، شاحن، كابل، باوربانك)...'
        : 'Search electronics (e.g. earbuds, charger, cable)...';
    }
    if (ind === 'beauty') {
      return isAr
        ? 'ابحث عن منتجات العناية والجمال (مثال: سيروم، كريم، عطر)...'
        : 'Search beauty & cosmetics (e.g. serum, cream, perfume)...';
    }
    if (ind === 'fashion' || (!ind && /أناقة|ملابس|fashion|clothing|apparel/i.test(nameEn + nameAr))) {
      return isAr
        ? 'ابحث عن منتج (مثال: قميص، فستان، بنطلون، قطن)...'
        : 'Search apparel (e.g. shirt, dress, trousers, cotton)...';
    }
    const storeName = isAr ? (storeProfile.nameAr || storeProfile.nameEn) : (storeProfile.nameEn || storeProfile.nameAr);
    return isAr ? `ابحث في منتجات ${storeName}...` : `Search products in ${storeName}...`;
  }, [activeTheme?.industry, storeProfile.nameAr, storeProfile.nameEn, isAr]);

  const mobileSearchPlaceholder = React.useMemo(() => {
    const ind = activeTheme?.industry;
    const nameEn = storeProfile.nameEn || '';
    const nameAr = storeProfile.nameAr || '';
    const isFood =
      ind === 'grocery' ||
      /food|kitchen|طعام|مأكولات|أكل|مطعم|وجبات|حلويات/i.test(nameEn) ||
      /food|kitchen|طعام|مأكولات|أكل|مطعم|وجبات|حلويات/i.test(nameAr);
    if (isFood) {
      return isAr ? 'ابحث (قهوة، عسل، وجبات)...' : 'Search (coffee, honey, meals)...';
    }
    if (ind === 'electronics') {
      return isAr ? 'ابحث (سماعة، شاحن، كابل)...' : 'Search (earbuds, charger)...';
    }
    if (ind === 'beauty') {
      return isAr ? 'ابحث (سيروم، كريم، عطر)...' : 'Search (serum, cream, perfume)...';
    }
    if (ind === 'fashion' || (!ind && /أناقة|ملابس|fashion|clothing|apparel/i.test(nameEn + nameAr))) {
      return isAr ? 'ابحث (قميص، فستان، قطن)...' : 'Search (shirt, dress, cotton)...';
    }
    const storeName = isAr ? (storeProfile.nameAr || storeProfile.nameEn) : (storeProfile.nameEn || storeProfile.nameAr);
    return isAr ? `ابحث في ${storeName}...` : `Search ${storeName}...`;
  }, [activeTheme?.industry, storeProfile.nameAr, storeProfile.nameEn, isAr]);

  const isMerchantStore =
    typeof window !== 'undefined' &&
    Boolean(
      new URLSearchParams(window.location.search).get('store') ||
      new URLSearchParams(window.location.search).get('subdomain') ||
      new URLSearchParams(window.location.search).get('tenant') ||
      (window.location.hostname.endsWith('.matjary.com') && !window.location.hostname.startsWith('www.'))
    );

  const showThemeSelector =
    !isMerchantStore &&
    (!storeProfile.nameAr ||
      storeProfile.nameAr === 'متجر الأناقة للأزياء' ||
      storeProfile.nameAr === 'متجر الأناقة المصرية') &&
    activeTheme.id === 'theme-rawnaq';

  return (
    <header className="sticky top-0 z-40 shadow-sm bg-white border-b border-slate-200">
      {/* Top Announcement & Theme Preview Bar */}
      <div
        className="text-white text-xs sm:text-sm py-2 px-3 sm:px-6 transition-colors"
        style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium truncate">
            {storeProfile.freeShippingThresholdPiasters > 0
              ? isAr
                ? `🚚 شحن مجاني للطلبات فوق ${freeShipText} لجميع محافظات مصر الـ ٢٧ | الدفع عند الاستلام متاح`
                : `🚚 Free shipping on orders over ${freeShipText} across all 27 Egyptian governorates | COD Available`
              : isAr
                ? '🚚 شحن وتوصيل سريع لجميع محافظات مصر الـ ٢٧ | الدفع عند الاستلام متاح'
                : '🚚 Fast nationwide delivery across all 27 Egyptian governorates | COD Available'}
          </p>

          {/* Theme preview controls only shown for platform demo, strictly hidden for merchant stores */}
          {showThemeSelector && (
            <div className="flex items-center gap-2 ms-auto">
              <label htmlFor="theme-preview-select" className="sr-only">
                {isAr ? 'معاينة القالب' : 'Theme Preview'}
              </label>
              <select
                id="theme-preview-select"
                aria-label={isAr ? 'معاينة قوالب متجري' : 'Preview Matjary Theme'}
                value={activeTheme.id}
                onChange={(e) => setThemeById(e.target.value)}
                className="bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer focus:bg-slate-900 focus:text-white"
              >
                {allThemes.map((th) => (
                  <option key={th.id} value={th.id} className="text-slate-900 bg-white">
                    {isAr ? `قالب: ${th.nameAr} (${th.name})` : `Theme: ${th.name} (${th.industry})`}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMaintenanceMode(true)}
                className="hidden lg:inline-flex items-center px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-medium transition"
                title={isAr ? 'معاينة وضع الصيانة بكلمة مرور' : 'Preview Password Maintenance Gate'}
              >
                {isAr ? '🔒 معاينة الصيانة' : '🔒 Maintenance Gate'}
              </button>

              <button
                type="button"
                onClick={() => setSuspendedMode(true)}
                className="hidden xl:inline-flex items-center px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-medium transition"
                title={isAr ? 'معاينة شاشة إيقاف المتجر' : 'Preview Suspended Store Screen'}
              >
                {isAr ? '⏸️ معاينة الإيقاف' : '⏸️ Suspended View'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Header Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
        {/* Mobile Hamburger (>=48px touch target) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={isAr ? 'فتح القائمة الرئيسية' : 'Toggle main navigation menu'}
          className="lg:hidden inline-flex items-center justify-center min-h-[48px] min-w-[48px] rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
        >
          <span className="text-xl" aria-hidden="true">
            {mobileMenuOpen ? '✕' : '☰'}
          </span>
        </button>

        {/* Store Logo & Brand Name */}
        <Link
          href="/"
          className="flex items-center gap-3 min-h-[48px] group shrink-0"
          aria-label={isAr ? storeProfile.nameAr : storeProfile.nameEn}
        >
          {storeProfile.logoUrl && !logoFailed ? (
            <div
              className={`w-11 h-11 ${buttonRadiusClass} bg-white border border-slate-200/90 shadow-sm flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105 shrink-0`}
            >
              <img
                src={storeProfile.logoUrl}
                alt={isAr ? (storeProfile.nameAr || activeTheme.nameAr) : (storeProfile.nameEn || activeTheme.name)}
                className="w-full h-full object-contain p-0.5"
                onError={() => setLogoFailed(true)}
              />
            </div>
          ) : (
            <div
              className={`w-11 h-11 ${buttonRadiusClass} text-white flex items-center justify-center font-extrabold text-xl shadow-sm transition-transform group-hover:scale-105 shrink-0`}
              style={{ backgroundColor: activeTheme.defaultAccentColor }}
            >
              {isAr ? storeProfile.logoLetterAr : storeProfile.logoLetterEn}
            </div>
          )}
          <div className="flex flex-col justify-center text-start">
            <span className="block font-extrabold text-sm sm:text-base md:text-lg text-slate-900 leading-tight">
              {isAr ? (storeProfile.nameAr || activeTheme.nameAr) : (storeProfile.nameEn || activeTheme.name)}
            </span>
            <span className="hidden sm:block text-[11px] md:text-xs text-slate-500 max-w-[230px] truncate">
              {isAr ? (storeProfile.nameAr || activeTheme.nameAr) : (storeProfile.nameEn || activeTheme.name)} •{' '}
              {isAr ? 'متجر معتمد' : 'Verified Store'}
            </span>
          </div>
        </Link>

        {/* Quick Search Bar (Desktop & Tablet) */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="hidden md:flex flex-1 max-w-md mx-2 relative"
        >
          <label htmlFor="header-quick-search" className="sr-only">
            {isAr ? 'ابحث في المتجر' : 'Search store products'}
          </label>
          <input
            id="header-quick-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className={`w-full min-h-[48px] ps-4 pe-12 bg-slate-100 focus:bg-white border border-slate-200 focus:border-slate-400 text-sm text-slate-900 ${buttonRadiusClass} transition`}
          />
          <button
            type="submit"
            aria-label={isAr ? 'تنفيذ البحث' : 'Submit search'}
            className="absolute inset-y-0 end-0 min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-600 hover:text-slate-900"
          >
            🔍
          </button>
        </form>

        {/* Action Buttons: Order Tracking, Language Switcher, Cart (>=48px touch targets) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/track"
            className={`hidden sm:inline-flex items-center gap-1.5 min-h-[48px] px-3.5 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs md:text-sm font-semibold ${buttonRadiusClass} transition`}
          >
            <span aria-hidden="true">📦</span>
            <span>{isAr ? 'تتبع طلبك' : 'Track Order'}</span>
          </Link>

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={isAr ? 'Switch language to English' : 'تغيير اللغة إلى العربية'}
            className={`inline-flex items-center justify-center min-h-[48px] min-w-[48px] px-3 border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs md:text-sm font-bold ${buttonRadiusClass} transition`}
          >
            {isAr ? 'EN' : 'عربي'}
          </button>

          <Link
            href="/cart"
            aria-label={
              isAr
                ? `سلة المشتريات (${cartCount} منتجات)`
                : `Shopping cart (${cartCount} items)`
            }
            className={`relative inline-flex items-center gap-2 min-h-[48px] min-w-[48px] px-3.5 text-white text-sm font-bold shadow-sm hover:opacity-95 ${buttonRadiusClass} transition`}
            style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
          >
            <span aria-hidden="true" className="text-base">
              🛒
            </span>
            <span className="hidden sm:inline">{isAr ? 'السلة' : 'Cart'}</span>
            <span
              className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-xs font-extrabold text-white"
              style={{ backgroundColor: activeTheme.defaultAccentColor }}
            >
              {cartCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Desktop 2-Level Navigation Bar */}
      <nav
        aria-label={isAr ? 'أقسام المتجر' : 'Store categories navigation'}
        className="hidden lg:block border-t border-slate-100 bg-slate-50/70"
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <ul className="flex items-center gap-1">
            {navMenu.map((item, idx) => {
              const hasChildren = Boolean(item.children && item.children.length > 0);
              const isOpen = openDropdownIdx === idx;

              return (
                <li
                  key={item.url + idx}
                  className="relative"
                  onMouseEnter={() => hasChildren && setOpenDropdownIdx(idx)}
                  onMouseLeave={() => hasChildren && setOpenDropdownIdx(null)}
                >
                  <div className="flex items-center">
                    <Link
                      href={item.url}
                      className="inline-flex items-center gap-1.5 min-h-[48px] px-4 text-sm font-semibold text-slate-700 hover:text-slate-950 hover:bg-slate-100/80 rounded-lg transition"
                    >
                      <span>{isAr ? item.labelAr : item.labelEn}</span>
                      {hasChildren && (
                        <span className="text-[10px] text-slate-400" aria-hidden="true">
                          ▼
                        </span>
                      )}
                    </Link>
                  </div>

                  {/* Level 2 Dropdown Menu */}
                  {hasChildren && isOpen && (
                    <div className="absolute top-full start-0 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                      {item.children?.map((child) => (
                        <Link
                          key={child.url + child.labelEn}
                          href={child.url}
                          onClick={() => setOpenDropdownIdx(null)}
                          className="flex items-center min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950 transition"
                        >
                          {isAr ? child.labelAr : child.labelEn}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
            <span>{isAr ? '✅ استبدال واسترجاع ١٤ يوماً' : '✅ 14-Day Easy Returns'}</span>
            <span>{isAr ? '💳 إنستاباي • ميزة • فودافون كاش • الدفع عند الاستلام' : '💳 COD • InstaPay • Meeza • Mobile Wallets'}</span>
          </div>
        </div>
      </nav>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-3 pb-2.5">
        <form onSubmit={handleSearchSubmit} role="search" className="relative flex">
          <label htmlFor="mobile-quick-search" className="sr-only">
            {isAr ? 'ابحث عن منتج' : 'Search products'}
          </label>
          <input
            id="mobile-quick-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={mobileSearchPlaceholder}
            className={`w-full min-h-[48px] ps-4 pe-12 bg-slate-100 border border-slate-200 text-sm text-slate-900 ${buttonRadiusClass}`}
          />
          <button
            type="submit"
            aria-label={isAr ? 'بحث' : 'Search'}
            className="absolute inset-y-0 end-0 min-w-[48px] min-h-[48px] flex items-center justify-center text-slate-700"
          >
            🔍
          </button>
        </form>
      </div>

      {/* Mobile Slide-Down 2-Level Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 shadow-xl">
          <nav aria-label={isAr ? 'قائمة الموبايل' : 'Mobile navigation'}>
            <ul className="space-y-1">
              {navMenu.map((item, idx) => {
                const hasChildren = Boolean(item.children && item.children.length > 0);
                const isExpanded = expandedMobileIdx === idx;

                return (
                  <li key={item.url + idx} className="border-b border-slate-100 last:border-none">
                    <div className="flex items-center justify-between">
                      <Link
                        href={item.url}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex-1 flex items-center min-h-[48px] text-base font-bold text-slate-900"
                      >
                        {isAr ? item.labelAr : item.labelEn}
                      </Link>
                      {hasChildren && (
                        <button
                          type="button"
                          onClick={() => setExpandedMobileIdx(isExpanded ? null : idx)}
                          aria-expanded={isExpanded}
                          aria-label={isAr ? 'عرض الأقسام الفرعية' : 'Toggle submenu'}
                          className="min-h-[48px] min-w-[48px] flex items-center justify-center text-slate-600"
                        >
                          {isExpanded ? '−' : '+'}
                        </button>
                      )}
                    </div>

                    {hasChildren && isExpanded && (
                      <ul className="ps-4 pb-2 space-y-1">
                        {item.children?.map((child) => (
                          <li key={child.url + child.labelEn}>
                            <Link
                              href={child.url}
                              onClick={() => setMobileMenuOpen(false)}
                              className="flex items-center min-h-[48px] text-sm font-medium text-slate-600 hover:text-slate-900"
                            >
                              • {isAr ? child.labelAr : child.labelEn}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 gap-2">
              <Link
                href="/track"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-center gap-2 min-h-[48px] bg-slate-100 text-slate-800 font-bold text-sm ${buttonRadiusClass}`}
              >
                📦 {isAr ? 'تتبع طلبك' : 'Track Order'}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMaintenanceMode(true);
                }}
                className={`flex items-center justify-center gap-2 min-h-[48px] bg-slate-100 text-slate-700 font-semibold text-xs ${buttonRadiusClass}`}
              >
                🔒 {isAr ? 'وضع الصيانة' : 'Maintenance Gate'}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
