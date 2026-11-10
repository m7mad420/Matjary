'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { formatEgp, piastersToEgp } from '@matjary/money';
import { ProductCard } from '@/components/ProductCard';
import { formatVariantOptions, useStore } from '@/lib/store-context';

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = typeof params?.slug === 'string' ? params.slug : '';

  const {
    locale,
    products,
    categories,
    activeTheme,
    storeProfile,
    buttonRadiusClass,
    addToCart,
    trackPixelEvent,
  } = useStore();

  const isAr = locale === 'ar';
  const product = useMemo(() => products.find((p) => p.slug === slug), [products, slug]);

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [selectedImageIdx, setSelectedImageIdx] = useState<number>(0);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [quantity, setQuantity] = useState<number>(1);

  // Initialize default option selection when product loads
  useEffect(() => {
    if (!product) return;
    const defaultVariant =
      product.variants.find((v) => !v.trackInventory || v.allowBackorder || v.stockQty > 0) ??
      product.variants[0];
    if (defaultVariant) {
      setSelectedOptions({ ...defaultVariant.options });
    }
    setSelectedImageIdx(0);
    setQuantity(1);
  }, [product]);

  // Resolve active variant matching selected options
  const activeVariant = useMemo(() => {
    if (!product) return undefined;
    const exact = product.variants.find((v) =>
      Object.entries(selectedOptions).every(([key, val]) => v.options[key] === val),
    );
    return exact ?? product.variants[0];
  }, [product, selectedOptions]);

  // Fire ViewContent pixel event (strictly gated by PDPL consent inside trackPixelEvent)
  useEffect(() => {
    if (!product) return;
    const businessName = isAr
      ? (storeProfile.nameAr || storeProfile.nameEn || 'متجري')
      : (storeProfile.nameEn || storeProfile.nameAr || 'Matjary');
    const pTitle = isAr ? product.titleAr : (product.titleEn || product.titleAr);
    if (typeof document !== 'undefined') {
      document.title = `${pTitle} | ${businessName}`;
    }
  }, [product, isAr, storeProfile.nameAr, storeProfile.nameEn]);

  useEffect(() => {
    if (!product || !activeVariant) return;
    trackPixelEvent('ViewContent', {
      content_ids: [activeVariant.sku],
      content_name: product.titleEn,
      content_type: 'product',
      value: piastersToEgp(activeVariant.pricePiasters),
      currency: 'EGP',
    });
  }, [product, activeVariant, trackPixelEvent]);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (!product || !activeVariant) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <span className="text-5xl block mb-4" aria-hidden="true">
          📦
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
          {isAr ? 'المنتج غير موجود' : 'Product Not Found'}
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          {isAr
            ? 'عذراً، لم نتمكن من العثور على هذا المنتج. تصفح باقي التشكيلة المتاحة.'
            : 'Sorry, we could not find this product. Explore our available catalog below.'}
        </p>
        <Link
          href="/products"
          className={`inline-flex items-center justify-center min-h-[48px] px-6 text-white font-bold text-sm ${buttonRadiusClass}`}
          style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
        >
          {isAr ? 'العودة إلى المنتجات' : 'Back to Catalog'}
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const isOutOfStock =
    activeVariant.trackInventory && !activeVariant.allowBackorder && activeVariant.stockQty <= 0;
  const isLowStock =
    !isOutOfStock &&
    activeVariant.trackInventory &&
    activeVariant.stockQty <= activeVariant.lowStockThreshold;
  const maxAllowedQty =
    activeVariant.trackInventory && !activeVariant.allowBackorder
      ? Math.max(1, activeVariant.stockQty)
      : 99;

  const price = activeVariant.pricePiasters;
  const compareAt = activeVariant.compareAtPricePiasters;
  const discountPct =
    compareAt && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;

  const currentImage = product.images[selectedImageIdx] ?? product.images[0];
  const variantLabel = formatVariantOptions(activeVariant, locale);

  // Build Order via WhatsApp pre-filled wa.me link (FR-WAP-002)
  const productUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `http://localhost:3000/products/${product.slug}`;

  const totalOrderPriceFormatted = formatEgp(price * quantity, locale);
  const waOrderText = isAr
    ? `مرحباً ${storeProfile.nameAr}، أرغب في طلب المنتج التالي:\n• المنتج: ${product.titleAr}\n• الخيار: ${variantLabel || 'الأساسي'} (SKU: ${activeVariant.sku})\n• الكمية: ${quantity}\n• الإجمالي: ${totalOrderPriceFormatted}\n• رابط المنتج: ${productUrl}`
    : `Hello ${storeProfile.nameEn}, I would like to order:\n• Product: ${product.titleEn}\n• Variant: ${variantLabel || 'Standard'} (SKU: ${activeVariant.sku})\n• Quantity: ${quantity}\n• Price: ${totalOrderPriceFormatted}\n• Link: ${productUrl}`;

  const waOrderHref = `https://wa.me/${storeProfile.whatsappNumber}?text=${encodeURIComponent(waOrderText)}`;

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(product, activeVariant, quantity);
    router.push('/checkout');
  };

  // schema.org/Product JSON-LD structured data (FR-CAT-007, FR-STF-011)
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: isAr ? product.titleAr : product.titleEn,
    description: isAr ? product.descriptionAr : product.descriptionEn,
    sku: activeVariant.sku,
    image: product.images.map((img) => img.url),
    brand: {
      '@type': 'Brand',
      name: isAr ? storeProfile.nameAr : storeProfile.nameEn,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'EGP',
      price: piastersToEgp(price).toFixed(2),
      availability: isOutOfStock
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.status === 'active')
    .sort((a, b) => (a.categoryId === product.categoryId ? -1 : 1) - (b.categoryId === product.categoryId ? -1 : 1))
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-28 md:pb-14">
      {/* Embedded schema.org/Product JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      {/* Breadcrumbs */}
      <nav
        aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
        className="text-xs font-semibold text-slate-500 flex flex-wrap items-center gap-2 mb-6"
      >
        <Link href="/" className="hover:text-slate-900">
          {isAr ? 'الرئيسية' : 'Home'}
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-slate-900">
          {isAr ? 'المنتجات' : 'Products'}
        </Link>
        {category && (
          <>
            <span>/</span>
            <Link href={`/collections/${category.slug}`} className="hover:text-slate-900">
              {isAr ? category.nameAr : category.nameEn}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-slate-900 truncate max-w-[240px]">
          {isAr ? product.titleAr : product.titleEn}
        </span>
      </nav>

      {/* Main Product Grid */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left / Start: Image Gallery with Click-to-Zoom Lightbox */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 aspect-square group">
            {currentImage && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={
                  isAr
                    ? 'اضغط لتكبير صورة المنتج'
                    : 'Click to open full-screen zoom image gallery'
                }
                className="w-full h-full block cursor-zoom-in"
              >
                <img
                  src={currentImage.url}
                  alt={isAr ? currentImage.altAr : currentImage.altEn}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            )}

            {/* Top Badges */}
            <div className="absolute top-3 start-3 flex flex-col gap-1.5 pointer-events-none">
              {discountPct > 0 && (
                <span className="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-extrabold shadow">
                  {isAr ? `وفّر ${discountPct}٪` : `Save ${discountPct}%`}
                </span>
              )}
              {isOutOfStock && (
                <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-extrabold shadow">
                  {isAr ? 'نفدت الكمية' : 'Out of Stock'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute bottom-3 end-3 min-h-[44px] px-3.5 rounded-xl bg-white/90 hover:bg-white text-slate-900 text-xs font-bold shadow border border-slate-200 flex items-center gap-1.5"
            >
              <span>🔍</span>
              <span>{isAr ? 'تكبير الصورة' : 'Click to Zoom'}</span>
            </button>
          </div>

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  aria-label={
                    isAr ? `عرض الصورة ${idx + 1}` : `View product image ${idx + 1}`
                  }
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                    selectedImageIdx === idx
                      ? 'border-slate-900 ring-2 ring-slate-900/20'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={isAr ? img.altAr : img.altEn}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right / End: Details, Variant Selector & High-Conversion CTAs */}
        <div className="lg:col-span-6 text-start flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            {/* Category & SKU */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {category && (
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                  {category.icon} {isAr ? category.nameAr : category.nameEn}
                </span>
              )}
              <span className="text-xs font-mono text-slate-500">
                SKU: <strong className="text-slate-800">{activeVariant.sku}</strong>
              </span>
            </div>

            {/* Product Title */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
              {isAr ? product.titleAr : product.titleEn}
            </h1>

            {/* Dynamic Variant Price & Stock Badge */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-950">
                    {formatEgp(price, locale)}
                  </span>
                  {compareAt && compareAt > price && (
                    <span className="text-sm text-slate-400 line-through">
                      {formatEgp(compareAt, locale)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {isAr
                    ? 'السعر شامل ضريبة القيمة المضافة ١٤٪'
                    : 'Price inclusive of 14% Egyptian VAT'}
                </p>
              </div>

              {/* Stock Status Indicator */}
              <div>
                {isOutOfStock ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">
                    ✕ {isAr ? 'نفدت الكمية لهذا الخيار' : 'Out of Stock'}
                  </span>
                ) : isLowStock ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
                    ⚡{' '}
                    {isAr
                      ? `مخزون منخفض: متبقي ${activeVariant.stockQty} فقط!`
                      : `Low Stock: Only ${activeVariant.stockQty} left!`}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                    ✓{' '}
                    {isAr
                      ? `متوفر في المخزون (${activeVariant.stockQty} قطعة)`
                      : `In Stock (${activeVariant.stockQty} available)`}
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {isAr ? product.descriptionAr : product.descriptionEn}
            </p>

            {/* Variant Option Selectors (e.g., Color, Size, Weight) */}
            {product.optionDefinitions.map((optDef) => {
              const currentSelection = selectedOptions[optDef.key];

              return (
                <div key={optDef.key} className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-slate-900">
                      {isAr ? optDef.nameAr : optDef.nameEn}:{' '}
                      <span className="font-semibold text-slate-600">
                        {optDef.values.find((v) => v.valueEn === currentSelection)?.[
                          isAr ? 'valueAr' : 'valueEn'
                        ] ?? currentSelection}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {optDef.values.map((val) => {
                      const isSelected = currentSelection === val.valueEn;
                      // Check if selecting this option value results in an out-of-stock variant
                      const candidateOptions = {
                        ...selectedOptions,
                        [optDef.key]: val.valueEn,
                      };
                      const candidateVariant = product.variants.find((v) =>
                        Object.entries(candidateOptions).every(
                          ([k, vOpt]) => v.options[k] === vOpt,
                        ),
                      );
                      const candidateOutOfStock =
                        !candidateVariant ||
                        (candidateVariant.trackInventory &&
                          !candidateVariant.allowBackorder &&
                          candidateVariant.stockQty <= 0);

                      return (
                        <button
                          key={val.valueEn}
                          type="button"
                          onClick={() => {
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [optDef.key]: val.valueEn,
                            }));
                            setQuantity(1);
                            // Switch gallery preview for color variants when multiple images exist
                            if (optDef.key === 'Color' && product.images.length > 1) {
                              const valIdx = optDef.values.findIndex(
                                (item) => item.valueEn === val.valueEn,
                              );
                              if (valIdx >= 0 && valIdx < product.images.length) {
                                setSelectedImageIdx(valIdx);
                              }
                            }
                          }}
                          className={`min-h-[48px] px-4 flex items-center gap-2 border-2 text-sm font-bold transition ${buttonRadiusClass} ${
                            isSelected
                              ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                              : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                          } ${candidateOutOfStock ? 'opacity-65' : ''}`}
                        >
                          {val.colorHex && (
                            <span
                              className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                              style={{ backgroundColor: val.colorHex }}
                              aria-hidden="true"
                            />
                          )}
                          <span className={candidateOutOfStock ? 'line-through' : ''}>
                            {isAr ? val.valueAr : val.valueEn}
                          </span>
                          {candidateOutOfStock && (
                            <span className="text-[10px] font-semibold">
                              ({isAr ? 'نفد' : 'Sold out'})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Quantity Selector (>=48px touch targets) */}
            <div className="space-y-2">
              <span className="block text-sm font-extrabold text-slate-900">
                {isAr ? 'الكمية' : 'Quantity'}
              </span>
              <div className="inline-flex items-center border border-slate-300 rounded-xl bg-white overflow-hidden">
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center text-lg font-extrabold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                >
                  −
                </button>
                <span
                  aria-live="polite"
                  className="min-w-[52px] text-center font-extrabold text-base text-slate-900"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= maxAllowedQty}
                  onClick={() => setQuantity((q) => Math.min(maxAllowedQty, q + 1))}
                  aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center text-lg font-extrabold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            {/* Primary Action Buttons: Add to Cart, Buy Now, Order via WhatsApp */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => addToCart(product, activeVariant, quantity)}
                  className={`min-h-[54px] px-6 font-extrabold text-base text-white shadow-md transition ${buttonRadiusClass} ${
                    isOutOfStock
                      ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                      : 'hover:opacity-95'
                  }`}
                  style={
                    !isOutOfStock
                      ? { backgroundColor: activeTheme.defaultPrimaryColor }
                      : undefined
                  }
                >
                  {isOutOfStock
                    ? isAr
                      ? 'نفدت الكمية حالياً'
                      : 'Out of Stock'
                    : isAr
                      ? '🛒 أضف إلى السلة'
                      : '🛒 Add to Cart'}
                </button>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleBuyNow}
                  className={`min-h-[54px] px-6 font-extrabold text-base text-white shadow-md transition ${buttonRadiusClass} ${
                    isOutOfStock
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : 'hover:opacity-95'
                  }`}
                  style={
                    !isOutOfStock
                      ? { backgroundColor: activeTheme.defaultAccentColor }
                      : undefined
                  }
                >
                  {isAr ? '⚡ اشترِ الآن (دفع سريع)' : '⚡ Buy Now'}
                </button>
              </div>

              {/* Order via WhatsApp CTA (FR-WAP-002) */}
              <a
                href={waOrderHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full min-h-[52px] px-6 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2.5 transition ${buttonRadiusClass}`}
              >
                <span className="text-lg" aria-hidden="true">
                  💬
                </span>
                <span>
                  {isAr
                    ? `اطلب مباشرة عبر واتساب (${totalOrderPriceFormatted})`
                    : `Order via WhatsApp (${totalOrderPriceFormatted})`}
                </span>
              </a>
            </div>
          </div>

          {/* Egyptian Trust & Delivery Guarantees */}
          <div className="pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <strong className="block text-slate-900">💵 {isAr ? 'الدفع عند الاستلام' : 'COD Available'}</strong>
              <span className="text-slate-500">
                {isAr ? 'معاينة الطلب قبل الاستلام' : 'Inspect package on delivery'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <strong className="block text-slate-900">🚚 {isAr ? 'شحن لـ ٢٧ محافظة' : '27 Governorates'}</strong>
              <span className="text-slate-500">
                {isAr ? '١-٢ يوم للقاهرة والجيزة' : '1–2 days Cairo & Giza'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <strong className="block text-slate-900">🔄 {isAr ? 'استرجاع ١٤ يوماً' : '14-Day Returns'}</strong>
              <span className="text-slate-500">
                {isAr ? 'قانون حماية المستهلك ١٨١/٢٠١٨' : 'Consumer Law 181/2018'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Specifications Table */}
      {Boolean(product.specs && product.specs.length > 0) && (
        <section className="mt-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm text-start">
          <h2 className="text-xl font-extrabold text-slate-900 mb-4">
            {isAr ? 'المواصفات والتفاصيل' : 'Specifications & Details'}
          </h2>
          <dl className="divide-y divide-slate-100">
            {(product.specs || []).map((spec) => (
              <div
                key={spec.labelEn}
                className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm"
              >
                <dt className="font-bold text-slate-600">
                  {isAr ? spec.labelAr : spec.labelEn}
                </dt>
                <dd className="sm:col-span-2 font-semibold text-slate-900">
                  {isAr ? spec.valueAr : spec.valueEn}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-12 text-start">
          <h2 className="text-2xl font-extrabold text-slate-900 mb-6">
            {isAr ? 'منتجات قد تعجبك أيضاً' : 'You May Also Like'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Add-to-Cart Bar (FR-STF-012) */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 p-3 shadow-2xl flex items-center justify-between gap-3">
        <div className="text-start">
          <span className="block font-extrabold text-base text-slate-950">
            {formatEgp(price * quantity, locale)}
          </span>
          <span className="block text-[11px] text-slate-500 truncate max-w-[140px]">
            {variantLabel || (isAr ? product.titleAr : product.titleEn)}
          </span>
        </div>
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={() => addToCart(product, activeVariant, quantity)}
          className={`flex-1 min-h-[48px] px-4 font-extrabold text-sm text-white ${buttonRadiusClass} ${
            isOutOfStock ? 'bg-slate-300 text-slate-600' : ''
          }`}
          style={!isOutOfStock ? { backgroundColor: activeTheme.defaultPrimaryColor } : undefined}
        >
          {isOutOfStock
            ? isAr
              ? 'نفدت الكمية'
              : 'Out of Stock'
            : isAr
              ? 'أضف إلى السلة'
              : 'Add to Cart'}
        </button>
      </div>

      {/* Click-to-Zoom Accessible Lightbox Modal */}
      {lightboxOpen && currentImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'معرض تكبير صور المنتج' : 'Product image zoom lightbox'}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-2xl w-full bg-white rounded-3xl p-3 sm:p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3">
              <p className="font-bold text-sm text-slate-800 truncate">
                {isAr ? currentImage.altAr : currentImage.altEn}
              </p>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label={isAr ? 'إغلاق التكبير' : 'Close zoom modal'}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-extrabold"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-50 aspect-square">
              <img
                src={currentImage.url}
                alt={isAr ? currentImage.altAr : currentImage.altEn}
                className="w-full h-full object-contain"
              />
            </div>

            {product.images.length > 1 && (
              <div className="mt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedImageIdx(
                      (idx) => (idx - 1 + product.images.length) % product.images.length,
                    )
                  }
                  className="min-h-[48px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-800"
                >
                  {isAr ? '→ السابقة' : '← Previous'}
                </button>
                <span className="text-xs font-bold text-slate-500">
                  {selectedImageIdx + 1} / {product.images.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedImageIdx((idx) => (idx + 1) % product.images.length)
                  }
                  className="min-h-[48px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-sm text-slate-800"
                >
                  {isAr ? 'التالية ←' : 'Next →'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
