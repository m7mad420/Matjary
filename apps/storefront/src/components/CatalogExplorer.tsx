'use client';

import React, { useMemo, useState } from 'react';
import { productMatchesQuery, type StoreProduct } from '@/lib/demo-catalog';
import { useStore } from '@/lib/store-context';
import { ProductCard } from './ProductCard';

export type CatalogSortKey = 'best_selling' | 'newest' | 'price_asc' | 'price_desc';

interface CatalogExplorerProps {
  titleAr: string;
  titleEn: string;
  subtitleAr?: string;
  subtitleEn?: string;
  badgeAr?: string;
  badgeEn?: string;
  initialQuery?: string;
  initialCategoryId?: string;
  scopedCollectionSlug?: string;
  showSearchExamples?: boolean;
}

export function CatalogExplorer({
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  badgeAr,
  badgeEn,
  initialQuery = '',
  initialCategoryId = 'all',
  scopedCollectionSlug,
  showSearchExamples = false,
}: CatalogExplorerProps) {
  const { locale, products, categories, activeTheme, buttonRadiusClass } = useStore();
  const isAr = locale === 'ar';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategoryId);
  const [minEgp, setMinEgp] = useState<string>('');
  const [maxEgp, setMaxEgp] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<CatalogSortKey>('best_selling');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  // Sync if initialQuery changes (e.g. from /search?q=...)
  React.useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  React.useEffect(() => {
    setSelectedCategory(initialCategoryId);
  }, [initialCategoryId]);

  const sizeOptions = ['S', 'M', 'L', 'XL', '250g', '500g', '30ml', '60ml'];
  const colorOptions: Array<{ en: string; ar: string }> = [
    { en: 'White', ar: 'أبيض' },
    { en: 'Black', ar: 'أسود' },
    { en: 'Sky Blue', ar: 'أزرق سماوي' },
    { en: 'Navy', ar: 'كحلي' },
    { en: 'Olive', ar: 'زيتي' },
    { en: 'Khaki', ar: 'كاكي' },
    { en: 'Tan Brown', ar: 'هافان جملي' },
  ];

  const getLowestPricePiasters = (p: StoreProduct): number =>
    Math.min(...p.variants.map((v) => v.pricePiasters));

  const filteredAndSorted = useMemo(() => {
    const minPiasters = minEgp.trim() !== '' ? Number(minEgp) * 100 : null;
    const maxPiasters = maxEgp.trim() !== '' ? Number(maxEgp) * 100 : null;

    const list = products.filter((p) => {
      if (p.status !== 'active') return false;

      if (scopedCollectionSlug && !p.collectionSlugs.includes(scopedCollectionSlug)) {
        return false;
      }

      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) {
        return false;
      }

      if (query.trim() && !productMatchesQuery(p, query, categories)) {
        return false;
      }

      const lowestPrice = getLowestPricePiasters(p);
      if (minPiasters !== null && Number.isFinite(minPiasters) && lowestPrice < minPiasters) {
        return false;
      }
      if (maxPiasters !== null && Number.isFinite(maxPiasters) && lowestPrice > maxPiasters) {
        return false;
      }

      if (selectedSize !== 'all') {
        const hasSize = p.variants.some((v) => v.options.Size === selectedSize);
        if (!hasSize) return false;
      }

      if (selectedColor !== 'all') {
        const hasColor = p.variants.some((v) => v.options.Color === selectedColor);
        if (!hasColor) return false;
      }

      if (inStockOnly) {
        const hasAvailable = p.variants.some(
          (v) => !v.trackInventory || v.allowBackorder || v.stockQty > 0,
        );
        if (!hasAvailable) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'price_asc':
          return getLowestPricePiasters(a) - getLowestPricePiasters(b);
        case 'price_desc':
          return getLowestPricePiasters(b) - getLowestPricePiasters(a);
        case 'best_selling':
        default:
          return b.soldCount - a.soldCount;
      }
    });
  }, [
    products,
    categories,
    scopedCollectionSlug,
    selectedCategory,
    query,
    minEgp,
    maxEgp,
    selectedSize,
    selectedColor,
    inStockOnly,
    sortBy,
  ]);

  const resetAllFilters = () => {
    setQuery('');
    setSelectedCategory(initialCategoryId);
    setMinEgp('');
    setMaxEgp('');
    setSelectedSize('all');
    setSelectedColor('all');
    setInStockOnly(false);
    setSortBy('best_selling');
  };

  const quickArabicQueries = ['قميس', 'القطن', 'أبيض', 'ابيض', 'سماعة', 'قهوة'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 mb-6 shadow-sm text-start">
        {badgeAr && (
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-extrabold text-white mb-3"
            style={{ backgroundColor: activeTheme.defaultAccentColor }}
          >
            {isAr ? badgeAr : badgeEn}
          </span>
        )}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {isAr ? titleAr : titleEn}
        </h1>
        {(subtitleAr || subtitleEn) && (
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
            {isAr ? subtitleAr : subtitleEn}
          </p>
        )}

        {/* Typo-Tolerant Arabic Search Input */}
        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="catalog-fuzzy-search" className="sr-only">
              {isAr ? 'بحث ذكي متسامح مع الأخطاء الإملائية' : 'Typo-tolerant Arabic & English search'}
            </label>
            <input
              id="catalog-fuzzy-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isAr
                  ? 'ابحث بالاسم أو الخامة أو اللون (يدعم الأخطاء الإملائية مثل: قميس، القطن، أبيض / ابيض)...'
                  : 'Search products, colors, SKUs (Arabic typo-tolerant: قميس, القطن, أبيض / ابيض)...'
              }
              className={`w-full min-h-[50px] ps-4 pe-11 bg-slate-50 focus:bg-white border border-slate-300 text-sm text-slate-900 ${buttonRadiusClass}`}
            />
            <span
              className="absolute inset-y-0 end-3 flex items-center text-slate-400 pointer-events-none"
              aria-hidden="true"
            >
              🔍
            </span>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort-select" className="text-xs font-bold text-slate-600 shrink-0">
              {isAr ? 'ترتيب حسب:' : 'Sort by:'}
            </label>
            <select
              id="catalog-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CatalogSortKey)}
              className={`min-h-[50px] px-3.5 bg-white border border-slate-300 text-sm font-bold text-slate-800 ${buttonRadiusClass}`}
            >
              <option value="best_selling">{isAr ? 'الأكثر مبيعاً' : 'Best Selling'}</option>
              <option value="newest">{isAr ? 'الأحدث وصولاً' : 'Newest Arrivals'}</option>
              <option value="price_asc">{isAr ? 'السعر: من الأقل للأعلى' : 'Price: Low to High'}</option>
              <option value="price_desc">{isAr ? 'السعر: من الأعلى للأقل' : 'Price: High to Low'}</option>
            </select>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className={`lg:hidden min-h-[50px] px-4 border border-slate-300 bg-slate-100 font-bold text-sm text-slate-800 ${buttonRadiusClass}`}
            >
              ⚙️ {isAr ? 'تصفية' : 'Filters'}
            </button>
          </div>
        </div>

        {/* One-Click Arabic Fuzzy Search Demo Chips */}
        {showSearchExamples && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              {isAr ? 'جرّب البحث الذكي بالعربية:' : 'Try Arabic fuzzy search:'}
            </span>
            {quickArabicQueries.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setQuery(chip)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                  query === chip
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
              >
                {chip}
              </button>
            ))}
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-2.5 py-1 text-xs font-bold text-rose-600 hover:underline"
              >
                {isAr ? 'مسح البحث ✕' : 'Clear ✕'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Layout: Sidebar Filters + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filters Sidebar */}
        <aside
          aria-label={isAr ? 'خيارات تصفية المنتجات' : 'Product filters'}
          className={`lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-6 text-start ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-extrabold text-base text-slate-900">
              {isAr ? 'تصفية النتائج' : 'Filter Products'}
            </h2>
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              {isAr ? 'إعادة ضبط' : 'Reset All'}
            </button>
          </div>

          {/* 1. Category Filter */}
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-2.5">
              {isAr ? 'القسم' : 'Category'}
            </h3>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`w-full min-h-[44px] px-3 rounded-xl text-start text-sm font-semibold transition flex items-center justify-between ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{isAr ? 'جميع الأقسام' : 'All Categories'}</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`w-full min-h-[44px] px-3 rounded-xl text-start text-sm font-semibold transition flex items-center gap-2 ${
                    selectedCategory === cat.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span className="truncate">{isAr ? cat.nameAr : cat.nameEn}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Price Range in EGP */}
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-2.5">
              {isAr ? 'نطاق السعر (ج.م)' : 'Price Range (EGP)'}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="filter-min-egp" className="sr-only">
                  {isAr ? 'أقل سعر' : 'Min price'}
                </label>
                <input
                  id="filter-min-egp"
                  type="number"
                  min={0}
                  value={minEgp}
                  onChange={(e) => setMinEgp(e.target.value)}
                  placeholder={isAr ? 'من (ج.م)' : 'Min EGP'}
                  className="w-full min-h-[44px] px-3 border border-slate-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label htmlFor="filter-max-egp" className="sr-only">
                  {isAr ? 'أعلى سعر' : 'Max price'}
                </label>
                <input
                  id="filter-max-egp"
                  type="number"
                  min={0}
                  value={maxEgp}
                  onChange={(e) => setMaxEgp(e.target.value)}
                  placeholder={isAr ? 'إلى (ج.م)' : 'Max EGP'}
                  className="w-full min-h-[44px] px-3 border border-slate-300 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          {/* 3. Size / Weight Variant Filter */}
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-2.5">
              {isAr ? 'المقاس / الحجم' : 'Size / Weight'}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedSize('all')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold border ${
                  selectedSize === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {isAr ? 'الكل' : 'All'}
              </button>
              {sizeOptions.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz === selectedSize ? 'all' : sz)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-bold border ${
                    selectedSize === sz
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Color Variant Filter */}
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-2.5">
              {isAr ? 'اللون' : 'Color'}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedColor('all')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold border ${
                  selectedColor === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {isAr ? 'الكل' : 'All'}
              </button>
              {colorOptions.map((col) => (
                <button
                  key={col.en}
                  type="button"
                  onClick={() => setSelectedColor(col.en === selectedColor ? 'all' : col.en)}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-bold border ${
                    selectedColor === col.en
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {isAr ? col.ar : col.en}
                </button>
              ))}
            </div>
          </div>

          {/* 5. In-Stock Availability Toggle */}
          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-center justify-between gap-3 min-h-[48px] cursor-pointer">
              <span className="text-sm font-bold text-slate-800">
                {isAr ? 'المتوفر في المخزون فقط' : 'In Stock Only'}
              </span>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-5 h-5 rounded accent-emerald-600 cursor-pointer"
              />
            </label>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-4 text-sm text-slate-600">
            <p className="font-semibold">
              {isAr
                ? `عرض ${filteredAndSorted.length} منتج`
                : `Showing ${filteredAndSorted.length} product${filteredAndSorted.length === 1 ? '' : 's'}`}
            </p>
          </div>

          {filteredAndSorted.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-sm">
              <span className="text-5xl block mb-3" aria-hidden="true">
                🔎
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 mb-2">
                {isAr ? 'لا توجد منتجات مطابقة لخيارات البحث' : 'No matching products found'}
              </h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                {isAr
                  ? 'جرّب تعديل كلمات البحث أو إزالة بعض الفلاتر لعرض جميع التشكيلات المتاحة.'
                  : 'Try adjusting your search keywords or clearing filters to explore our full catalog.'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className={`min-h-[48px] px-6 text-white font-bold text-sm ${buttonRadiusClass}`}
                style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
              >
                {isAr ? 'عرض جميع المنتجات' : 'Reset All Filters'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredAndSorted.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
