'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatEgp } from '@matjary/money';
import { formatCairoDateTime } from '@matjary/i18n';
import { DISCOUNT_RULES } from '@/lib/demo-catalog';
import { useStore } from '@/lib/store-context';

export default function CartPage() {
  const {
    locale,
    activeTheme,
    storeProfile,
    buttonRadiusClass,
    cart,
    cartCount,
    cartSubtotalPiasters,
    cartExpiresAt,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    appliedDiscountCode,
    applyDiscountCode,
    removeDiscountCode,
    evaluateDiscount,
  } = useStore();

  const isAr = locale === 'ar';
  const [couponInput, setCouponInput] = useState(appliedDiscountCode);
  const [couponFeedback, setCouponFeedback] = useState<{
    valid: boolean;
    text: string;
  } | null>(null);

  const estimatedBaseShipping =
    cartSubtotalPiasters >= storeProfile.freeShippingThresholdPiasters ? 0 : 4500;

  const activeEvaluation = appliedDiscountCode
    ? evaluateDiscount(appliedDiscountCode, cartSubtotalPiasters, estimatedBaseShipping)
    : null;

  const itemDiscount = activeEvaluation?.valid ? activeEvaluation.itemDiscountPiasters : 0;
  const shippingDiscount = activeEvaluation?.valid ? activeEvaluation.shippingDiscountPiasters : 0;
  const finalEstimatedShipping = Math.max(0, estimatedBaseShipping - shippingDiscount);
  const estimatedGrandTotal =
    Math.max(0, cartSubtotalPiasters - itemDiscount) + finalEstimatedShipping;

  const remainingForFreeShipping = Math.max(
    0,
    storeProfile.freeShippingThresholdPiasters - cartSubtotalPiasters,
  );
  const freeShippingProgressPct = Math.min(
    100,
    Math.round((cartSubtotalPiasters / storeProfile.freeShippingThresholdPiasters) * 100),
  );

  const handleApplyCoupon = (codeToApply: string) => {
    const res = applyDiscountCode(codeToApply);
    setCouponInput(codeToApply.toUpperCase());
    setCouponFeedback({
      valid: res.valid,
      text: isAr ? res.messageAr : res.messageEn,
    });
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-sm">
          <span className="text-6xl block mb-4" aria-hidden="true">
            🛒
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
            {isAr ? 'سلة المشتريات فارغة حالياً' : 'Your Shopping Cart is Empty'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto mb-7">
            {isAr
              ? 'تصفح أحدث المنتجات والعروض اليومية، وستُحفظ سلتك تلقائياً لمدة ٣٠ يوماً بدون الحاجة لتسجيل حساب.'
              : 'Explore our latest products and daily deals. Your guest cart is automatically saved for 30 days.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products"
              className={`inline-flex items-center justify-center min-h-[52px] px-7 text-white font-extrabold text-base shadow-md ${buttonRadiusClass}`}
              style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
            >
              {isAr ? 'تصفح المنتجات الآن' : 'Start Shopping'}
            </Link>
            <Link
              href="/track"
              className={`inline-flex items-center justify-center min-h-[52px] px-6 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm ${buttonRadiusClass}`}
            >
              📦 {isAr ? 'تتبع طلب سابق' : 'Track Existing Order'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Build WhatsApp Cart summary link (FR-WAP-003)
  const waLines = cart
    .map(
      (item, i) =>
        `${i + 1}. ${isAr ? item.titleAr : item.titleEn} (${
          isAr ? item.variantLabelAr : item.variantLabelEn
        }) × ${item.quantity} = ${formatEgp(item.unitPricePiasters * item.quantity, locale)}`,
    )
    .join('\n');
  const waCartText = isAr
    ? `مرحباً ${storeProfile.nameAr}، أود إتمام طلب السلة التالية:\n${waLines}\nالإجمالي التقديري: ${formatEgp(
        estimatedGrandTotal,
        'ar',
      )}`
    : `Hello ${storeProfile.nameEn}, I would like to order my cart:\n${waLines}\nEstimated Total: ${formatEgp(
        estimatedGrandTotal,
        'en',
      )}`;
  const waCartHref = `https://wa.me/${storeProfile.whatsappNumber}?text=${encodeURIComponent(waCartText)}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="text-start">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {isAr ? `سلة المشتريات (${cartCount})` : `Shopping Cart (${cartCount})`}
          </h1>
          {cartExpiresAt && (
            <p className="text-xs text-slate-500 mt-1">
              🕒{' '}
              {isAr
                ? `سلتك محفوظة تلقائياً كزائر لمدة ٣٠ يوماً (حتى ${formatCairoDateTime(cartExpiresAt, 'ar')})`
                : `Guest cart saved for 30 days (until ${formatCairoDateTime(cartExpiresAt, 'en')})`}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="min-h-[44px] px-3.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition"
        >
          🗑️ {isAr ? 'إفراغ السلة' : 'Clear Cart'}
        </button>
      </div>

      {/* Free Shipping Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 mb-6 shadow-sm text-start">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold mb-2">
          {remainingForFreeShipping === 0 ? (
            <span className="text-emerald-700">
              🎉{' '}
              {isAr
                ? 'تهانينا! طلبك مؤهل للشحن المجاني لجميع محافظات مصر!'
                : 'Congratulations! Your order qualifies for FREE shipping across Egypt!'}
            </span>
          ) : (
            <span className="text-slate-800">
              🚚{' '}
              {isAr
                ? `أضف منتجات بقيمة ${formatEgp(remainingForFreeShipping, 'ar')} للحصول على شحن مجاني!`
                : `Add ${formatEgp(remainingForFreeShipping, 'en')} more to unlock FREE shipping!`}
            </span>
          )}
          <span className="text-slate-500">{freeShippingProgressPct}%</span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-300 rounded-full"
            style={{
              width: `${freeShippingProgressPct}%`,
              backgroundColor: activeTheme.defaultAccentColor,
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Line Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => {
            const lineTotal = item.unitPricePiasters * item.quantity;
            const variantLabel = isAr ? item.variantLabelAr : item.variantLabelEn;

            return (
              <article
                key={item.variantId}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <Link
                  href={`/products/${item.productSlug}`}
                  className="w-24 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0"
                >
                  <img
                    src={item.imageUrl}
                    alt={isAr ? item.titleAr : item.titleEn}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 text-start min-w-0">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="font-extrabold text-base text-slate-900 hover:underline line-clamp-2"
                  >
                    {isAr ? item.titleAr : item.titleEn}
                  </Link>

                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {variantLabel && (
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-bold">
                        {variantLabel}
                      </span>
                    )}
                    <span className="text-xs font-mono text-slate-400">SKU: {item.sku}</span>
                  </div>

                  <p className="text-sm font-bold text-slate-700 mt-2">
                    {formatEgp(item.unitPricePiasters, locale)}{' '}
                    <span className="text-xs font-normal text-slate-400">
                      {isAr ? 'للقطعة' : 'each'}
                    </span>
                  </p>
                </div>

                {/* Quantity +/- & Remove (>=48px touch targets) */}
                <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  <span className="font-extrabold text-base sm:text-lg text-slate-950">
                    {formatEgp(lineTotal, locale)}
                  </span>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                        aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}
                        className="min-h-[48px] min-w-[48px] flex items-center justify-center font-extrabold text-slate-700 hover:bg-slate-100"
                      >
                        −
                      </button>
                      <span className="min-w-[38px] text-center font-extrabold text-sm text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                        aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                        className="min-h-[48px] min-w-[48px] flex items-center justify-center font-extrabold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      aria-label={
                        isAr ? `حذف ${item.titleAr} من السلة` : `Remove ${item.titleEn} from cart`
                      }
                      className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-rose-600 flex items-center justify-center transition"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Summary & Discount Code Box */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5 text-start sticky top-28">
          <h2 className="text-lg font-extrabold text-slate-900">
            {isAr ? 'ملخص السلة وكود الخصم' : 'Order Summary & Promo Code'}
          </h2>

          {/* Discount Code Form */}
          <div className="space-y-2">
            <label htmlFor="cart-coupon-input" className="block text-xs font-bold text-slate-700">
              {isAr ? 'هل لديك كود خصم؟' : 'Have a discount code?'}
            </label>
            <div className="flex gap-2">
              <input
                id="cart-coupon-input"
                type="text"
                dir="ltr"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="WELCOME10 / FREESHIP / EGP50"
                className={`flex-1 min-h-[48px] px-3.5 border border-slate-300 text-sm font-mono uppercase text-slate-900 ${buttonRadiusClass}`}
              />
              <button
                type="button"
                onClick={() => handleApplyCoupon(couponInput)}
                className={`min-h-[48px] px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm ${buttonRadiusClass}`}
              >
                {isAr ? 'تطبيق' : 'Apply'}
              </button>
            </div>

            {/* Quick-apply demo codes */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {DISCOUNT_RULES.map((rule) => (
                <button
                  key={rule.code}
                  type="button"
                  onClick={() => handleApplyCoupon(rule.code)}
                  className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-mono text-[11px] font-bold"
                >
                  + {rule.code}
                </button>
              ))}
            </div>

            {couponFeedback && (
              <p
                role="status"
                className={`text-xs font-bold ${
                  couponFeedback.valid ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {couponFeedback.text}
              </p>
            )}

            {appliedDiscountCode && activeEvaluation?.valid && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <span className="font-bold text-emerald-800">
                  🏷️ {appliedDiscountCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removeDiscountCode();
                    setCouponFeedback(null);
                    setCouponInput('');
                  }}
                  className="text-rose-600 font-bold hover:underline"
                >
                  {isAr ? 'إزالة' : 'Remove'}
                </button>
              </div>
            )}
          </div>

          {/* Itemized Breakdown */}
          <dl className="space-y-2.5 pt-4 border-t border-slate-100 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <dt>{isAr ? 'المجموع الفرعي للمنتجات' : 'Items Subtotal'}</dt>
              <dd className="font-bold text-slate-900">
                {formatEgp(cartSubtotalPiasters, locale)}
              </dd>
            </div>

            {itemDiscount > 0 && (
              <div className="flex items-center justify-between text-emerald-700 font-bold">
                <dt>
                  {isAr ? `خصم الكوبون (${appliedDiscountCode})` : `Discount (${appliedDiscountCode})`}
                </dt>
                <dd>− {formatEgp(itemDiscount, locale)}</dd>
              </div>
            )}

            <div className="flex items-center justify-between text-slate-600">
              <dt>{isAr ? 'الشحن التقديري (القاهرة والجيزة)' : 'Est. Shipping (Cairo/Giza)'}</dt>
              <dd className="font-bold text-slate-900">
                {finalEstimatedShipping === 0
                  ? isAr
                    ? 'مجاني'
                    : 'FREE'
                  : formatEgp(finalEstimatedShipping, locale)}
              </dd>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
              <dt className="font-extrabold text-base text-slate-950">
                {isAr ? 'الإجمالي التقديري' : 'Estimated Total'}
              </dt>
              <dd className="font-extrabold text-xl text-slate-950">
                {formatEgp(estimatedGrandTotal, locale)}
              </dd>
            </div>
            <p className="text-[11px] text-slate-500">
              {isAr
                ? 'شامل ضريبة القيمة المضافة ١٤٪ — يتم تحديد رسوم المحافظة بدقة في الخطوة التالية.'
                : 'Includes 14% VAT — Exact governorate shipping calculated at checkout.'}
            </p>
          </dl>

          {/* Proceed to Checkout & WhatsApp Cart CTAs */}
          <div className="space-y-2.5 pt-2">
            <Link
              href="/checkout"
              className={`w-full min-h-[54px] px-6 text-white font-extrabold text-base shadow-md flex items-center justify-center hover:opacity-95 transition ${buttonRadiusClass}`}
              style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
            >
              {isAr ? 'إتمام الطلب الآن ←' : 'Proceed to Checkout →'}
            </Link>

            <a
              href={waCartHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full min-h-[48px] px-5 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-sm flex items-center justify-center gap-2 transition ${buttonRadiusClass}`}
            >
              <span>💬</span>
              <span>{isAr ? 'أرسل السلة عبر واتساب' : 'Order Cart via WhatsApp'}</span>
            </a>

            <Link
              href="/products"
              className="block text-center text-xs font-bold text-slate-600 hover:text-slate-900 pt-1"
            >
              {isAr ? 'متابعة التسوق وإضافة منتجات أخرى' : 'Continue Shopping'}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
