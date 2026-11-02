'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getCityById, getGovernorateById, isValidEgyptianPhone } from '@matjary/eg-geo';
import { formatCairoDateTime } from '@matjary/i18n';
import { formatEgp } from '@matjary/money';
import { getSavedLocalOrders, lookupTrackedOrder } from '@/lib/api-client';
import { PRE_SEEDED_ORDERS, type TrackedOrder } from '@/lib/demo-catalog';
import { useStore } from '@/lib/store-context';

function OrderTrackingContent() {
  const searchParams = useSearchParams();
  const { locale, activeTheme, storeProfile, buttonRadiusClass } = useStore();
  const isAr = locale === 'ar';

  const [orderInput, setOrderInput] = useState(searchParams.get('order') ?? '');
  const [phoneInput, setPhoneInput] = useState(searchParams.get('phone') ?? '');
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [recentLocalOrders, setRecentLocalOrders] = useState<TrackedOrder[]>([]);

  useEffect(() => {
    setRecentLocalOrders(getSavedLocalOrders());
  }, []);

  const performLookup = useCallback(
    async (ord: string, ph: string) => {
      setErrorMessage(null);
      if (!ord.trim()) {
        setErrorMessage(
          isAr ? 'يرجى إدخال رقم الطلب (مثال: #1042).' : 'Please enter your order number (e.g. #1042).',
        );
        return;
      }
      if (!isValidEgyptianPhone(ph)) {
        setErrorMessage(
          isAr
            ? 'يرجى إدخال رقم الموبايل المصري المسجل في الطلب (010 / 011 / 012 / 015).'
            : 'Please enter the Egyptian mobile number used at checkout (010/011/012/015).',
        );
        return;
      }

      setIsLoading(true);
      try {
        const result = await lookupTrackedOrder(ord, ph);
        if (!result) {
          setTrackedOrder(null);
          setErrorMessage(
            isAr
              ? 'لم يتم العثور على طلب مطابق لرقم الطلب ورقم الموبايل المدخلين. تأكد من البيانات أو جرّب الأمثلة أدناه.'
              : 'No matching order found for that Order # and mobile number. Check details or try a demo order below.',
          );
        } else {
          setTrackedOrder(result);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [isAr],
  );

  // Auto-lookup if query params ?order=...&phone=... are provided (e.g. from Checkout Confirmation)
  useEffect(() => {
    const qOrder = searchParams.get('order');
    const qPhone = searchParams.get('phone');
    if (qOrder && qPhone) {
      setOrderInput(qOrder);
      setPhoneInput(qPhone);
      void performLookup(qOrder, qPhone);
    }
  }, [searchParams, performLookup]);

  const demoOrderShortcuts = [...recentLocalOrders.slice(0, 2), ...PRE_SEEDED_ORDERS];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Lookup Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm text-start">
        <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold mb-3">
          📦 {isAr ? 'تتبع الشحنات بدون تسجيل دخول' : 'Self-Service Order Tracking — No Login Needed'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {isAr ? 'تتبع حالة طلبك وشحنتك لحظياً' : 'Track Your Order & Bosta Shipment'}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5">
          {isAr
            ? 'أدخل رقم الطلب ورقم الموبايل المصري المسجل أثناء الشراء لمعرفة خط سير الشحنة ورقم البوليصة (AWB).'
            : 'Enter your Order Number and Egyptian mobile number to view your live fulfilment timeline and AWB.'}
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void performLookup(orderInput, phoneInput);
          }}
          className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-4">
            <label htmlFor="track-order-no" className="block text-xs font-bold text-slate-700 mb-1">
              {isAr ? 'رقم الطلب *' : 'Order Number *'}
            </label>
            <input
              id="track-order-no"
              type="text"
              dir="ltr"
              required
              value={orderInput}
              onChange={(e) => setOrderInput(e.target.value)}
              placeholder="#1042"
              className={`w-full min-h-[50px] px-4 border border-slate-300 font-mono text-sm text-slate-900 ${buttonRadiusClass}`}
            />
          </div>

          <div className="sm:col-span-5">
            <label htmlFor="track-phone" className="block text-xs font-bold text-slate-700 mb-1">
              {isAr ? 'رقم الموبايل المصري *' : 'Egyptian Mobile Number *'}
            </label>
            <input
              id="track-phone"
              type="tel"
              dir="ltr"
              required
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="01012345678"
              className={`w-full min-h-[50px] px-4 border border-slate-300 text-sm text-slate-900 ${buttonRadiusClass}`}
            />
          </div>

          <div className="sm:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full min-h-[50px] px-5 text-white font-extrabold text-sm shadow-md hover:opacity-95 transition ${buttonRadiusClass}`}
              style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
            >
              {isLoading
                ? isAr
                  ? 'جاري البحث...'
                  : 'Searching...'
                : isAr
                  ? 'تتبع الآن'
                  : 'Track Order'}
            </button>
          </div>
        </form>

        {/* Quick Demo & Recent Orders Pills */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500">
            {isAr ? 'طلبات جاهزة للتجربة السريعة:' : 'Quick lookup examples:'}
          </span>
          {demoOrderShortcuts.map((sample) => (
            <button
              key={sample.orderNumber}
              type="button"
              onClick={() => {
                setOrderInput(sample.orderNumber);
                setPhoneInput(sample.phone);
                void performLookup(sample.orderNumber, sample.phone);
              }}
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-800 transition"
            >
              <span dir="ltr">
                {sample.orderNumber} ({sample.phone})
              </span>
            </button>
          ))}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold"
          >
            ⚠️ {errorMessage}
          </div>
        )}
      </div>

      {/* Tracked Order Result & Visual 5-Step Fulfilment Stepper */}
      {trackedOrder && (
        <div className="mt-7 space-y-6 text-start">
          {/* Header & Courier AWB Banner */}
          <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {isAr
                      ? `الطلب ${trackedOrder.orderNumber}`
                      : `Order ${trackedOrder.orderNumber}`}
                  </h2>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                    {isAr
                      ? trackedOrder.timeline.find((s) => s.current)?.titleAr ?? 'قيد التنفيذ'
                      : trackedOrder.timeline.find((s) => s.current)?.titleEn ?? 'In Progress'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {isAr ? 'تاريخ الطلب:' : 'Placed on:'}{' '}
                  {formatCairoDateTime(trackedOrder.createdAt, locale)}
                </p>
              </div>

              {/* AWB & External Courier Tracking Link */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-4">
                <div>
                  <span className="block text-[11px] font-bold text-slate-500">
                    {isAr ? trackedOrder.courierNameAr : trackedOrder.courierNameEn}
                  </span>
                  <span className="font-mono font-extrabold text-sm text-slate-950" dir="ltr">
                    AWB: {trackedOrder.awbNumber}
                  </span>
                </div>
                <a
                  href={trackedOrder.courierTrackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center min-h-[44px] px-4 text-white font-bold text-xs shadow-sm ${buttonRadiusClass}`}
                  style={{ backgroundColor: activeTheme.defaultAccentColor }}
                >
                  {isAr ? 'تتبع على موقع بوسطة ↗' : 'Track on Bosta ↗'}
                </a>
              </div>
            </div>

            {/* Visual 5-Step Fulfilment Stepper */}
            <div className="mt-7">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-slate-500 mb-5">
                {isAr ? 'مراحل تجهيز وتوصيل الشحنة' : 'Fulfilment & Delivery Progress'}
              </h3>

              <ol className="relative space-y-6">
                {trackedOrder.timeline.map((step, index) => {
                  const isLast = index === trackedOrder.timeline.length - 1;
                  return (
                    <li key={step.key} className="relative flex items-start gap-4">
                      {/* Connector Line */}
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`absolute top-10 start-[19px] w-0.5 h-[calc(100%-12px)] ${
                            step.completed ? 'bg-emerald-500' : 'bg-slate-200'
                          }`}
                        />
                      )}

                      {/* Step Circle */}
                      <div
                        className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 transition ${
                          step.current
                            ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/25'
                            : step.completed
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-100 text-slate-400 border border-slate-300'
                        }`}
                      >
                        {step.completed ? '✓' : index + 1}
                      </div>

                      {/* Step Details */}
                      <div className="flex-1 pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4
                            className={`font-extrabold text-sm sm:text-base ${
                              step.completed ? 'text-slate-950' : 'text-slate-400'
                            }`}
                          >
                            {isAr ? step.titleAr : step.titleEn}
                          </h4>
                          {step.timestamp && (
                            <span className="text-xs font-medium text-slate-500">
                              {formatCairoDateTime(step.timestamp, locale)}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs sm:text-sm mt-0.5 ${
                            step.completed ? 'text-slate-600' : 'text-slate-400'
                          }`}
                        >
                          {isAr ? step.descriptionAr : step.descriptionEn}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          {/* Items & Address Details */}
          <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-3">
              <h3 className="font-extrabold text-base text-slate-900">
                {isAr ? 'المنتجات داخل الشحنة' : 'Items in Shipment'}
              </h3>
              <ul className="divide-y divide-slate-100">
                {trackedOrder.items.map((item) => (
                  <li key={item.variantId} className="py-3 flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={isAr ? item.titleAr : item.titleEn}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="font-bold text-sm text-slate-900 hover:underline block truncate"
                      >
                        {isAr ? item.titleAr : item.titleEn}
                      </Link>
                      <span className="text-xs text-slate-500">
                        {isAr ? item.variantLabelAr : item.variantLabelEn} × {item.quantity}
                      </span>
                    </div>
                    <span className="font-extrabold text-sm text-slate-900">
                      {formatEgp(item.lineTotalPiasters, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-5 bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-3 text-sm">
              <h3 className="font-extrabold text-base text-slate-900">
                {isAr ? 'تفاصيل التوصيل والدفع' : 'Delivery & Payment Summary'}
              </h3>
              <div className="text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-900">{trackedOrder.customerName}</p>
                <p dir="ltr">{trackedOrder.normalizedPhone}</p>
                <p>
                  {isAr
                    ? getGovernorateById(trackedOrder.governorateId)?.nameAr
                    : getGovernorateById(trackedOrder.governorateId)?.nameEn}{' '}
                  —{' '}
                  {isAr
                    ? getCityById(trackedOrder.governorateId, trackedOrder.cityId)?.nameAr
                    : getCityById(trackedOrder.governorateId, trackedOrder.cityId)?.nameEn}
                </p>
                <p>{trackedOrder.streetAddress}</p>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-extrabold text-base text-slate-950">
                <span>{isAr ? 'الإجمالي' : 'Grand Total'}</span>
                <span>{formatEgp(trackedOrder.totalPiasters, locale)}</span>
              </div>

              <a
                href={`https://wa.me/${storeProfile.whatsappNumber}?text=${encodeURIComponent(
                  isAr
                    ? `مرحباً، أستفسر عن طلبي رقم ${trackedOrder.orderNumber} (بوليصة: ${trackedOrder.awbNumber})`
                    : `Hello, inquiring about my order ${trackedOrder.orderNumber} (AWB: ${trackedOrder.awbNumber})`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full min-h-[48px] bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs flex items-center justify-center gap-2 ${buttonRadiusClass}`}
              >
                💬 {isAr ? 'مساعدة حول الطلب عبر واتساب' : 'WhatsApp Order Support'}
              </a>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
          جاري تحميل صفحة تتبع الطلبات...
        </div>
      }
    >
      <OrderTrackingContent />
    </Suspense>
  );
}
