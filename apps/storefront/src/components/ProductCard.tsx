'use client';

import React from 'react';
import Link from 'next/link';
import { formatEgp } from '@matjary/money';
import { formatVariantOptions, useStore } from '@/lib/store-context';
import type { StoreProduct } from '@/lib/demo-catalog';

export function ProductCard({ product }: { product: StoreProduct }) {
  const { locale, activeTheme, buttonRadiusClass, addToCart, categories } = useStore();
  const isAr = locale === 'ar';

  const firstAvailableVariant =
    product.variants.find((v) => !v.trackInventory || v.allowBackorder || v.stockQty > 0) ??
    product.variants[0];

  const totalStock = product.variants.reduce((sum, v) => sum + v.stockQty, 0);
  const isOutOfStock = product.variants.every(
    (v) => v.trackInventory && !v.allowBackorder && v.stockQty <= 0,
  );
  const isLowStock = !isOutOfStock && totalStock > 0 && totalStock <= 8;

  const price = firstAvailableVariant.pricePiasters;
  const compareAt = firstAvailableVariant.compareAtPricePiasters;
  const discountPct =
    compareAt && compareAt > price
      ? Math.round(((compareAt - price) / compareAt) * 100)
      : 0;

  const category = categories.find((c) => c.id === product.categoryId);
  const mainImage = product.images[0];

  return (
    <article className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col">
      {/* Image Container */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square bg-slate-100 overflow-hidden"
      >
        {mainImage && (
          <img
            src={mainImage.url}
            alt={isAr ? mainImage.altAr : mainImage.altEn}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 start-3 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-xs font-extrabold shadow">
              {isAr ? `خصم ${discountPct}٪` : `-${discountPct}%`}
            </span>
          )}
          {isOutOfStock && (
            <span className="px-2.5 py-1 rounded-full bg-slate-900 text-white text-xs font-bold shadow">
              {isAr ? 'نفدت الكمية' : 'Out of Stock'}
            </span>
          )}
          {isLowStock && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold shadow">
              {isAr ? `متبقي ${totalStock} فقط` : `Only ${totalStock} left`}
            </span>
          )}
        </div>
      </Link>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-start">
        <div>
          {category && (
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              {category.icon} {isAr ? category.nameAr : category.nameEn}
            </span>
          )}

          <h3 className="mt-1 font-bold text-sm sm:text-base text-slate-900 line-clamp-2 leading-snug">
            <Link href={`/products/${product.slug}`} className="hover:underline">
              {isAr ? product.titleAr : product.titleEn}
            </Link>
          </h3>

          {product.variants.length > 1 && (
            <p className="mt-1 text-xs text-slate-500">
              {isAr
                ? `${product.variants.length} خيارات متاحة (${formatVariantOptions(firstAvailableVariant, 'ar')})`
                : `${product.variants.length} options (${formatVariantOptions(firstAvailableVariant, 'en')})`}
            </p>
          )}
        </div>

        <div>
          {/* Pricing in EGP */}
          <div className="flex items-baseline flex-wrap gap-2 mb-3">
            <span className="font-extrabold text-base sm:text-lg text-slate-950">
              {formatEgp(price, locale)}
            </span>
            {compareAt && compareAt > price && (
              <span className="text-xs text-slate-400 line-through">
                {formatEgp(compareAt, locale)}
              </span>
            )}
          </div>

          {/* Quick Add to Cart Button (>=48px touch target) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => addToCart(product, firstAvailableVariant, 1)}
              className={`flex-1 min-h-[48px] px-3 text-xs sm:text-sm font-bold text-white shadow-sm transition ${buttonRadiusClass} ${
                isOutOfStock ? 'bg-slate-300 text-slate-600 cursor-not-allowed' : 'hover:opacity-95'
              }`}
              style={!isOutOfStock ? { backgroundColor: activeTheme.defaultPrimaryColor } : undefined}
            >
              {isOutOfStock
                ? isAr
                  ? 'نفدت الكمية'
                  : 'Out of Stock'
                : isAr
                  ? 'أضف إلى السلة +'
                  : 'Add to Cart +'}
            </button>

            <Link
              href={`/products/${product.slug}`}
              aria-label={isAr ? `عرض تفاصيل ${product.titleAr}` : `View details of ${product.titleEn}`}
              className={`inline-flex items-center justify-center min-h-[48px] min-w-[48px] border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-sm ${buttonRadiusClass} transition`}
            >
              👁️
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
