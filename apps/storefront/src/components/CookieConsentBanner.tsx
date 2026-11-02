'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store-context';

export function CookieConsentBanner() {
  const { locale, consentStatus, setConsentStatus, storeProfile, activeTheme, buttonRadiusClass } =
    useStore();
  const [showDetails, setShowDetails] = useState(false);

  if (consentStatus !== 'unset') {
    return null;
  }

  const isAr = locale === 'ar';

  return (
    <section
      role="region"
      aria-label={
        isAr
          ? 'إشعار ملفات تعريف الارتباط وحماية البيانات الشخصية'
          : 'Cookie and Personal Data Protection Consent'
      }
      className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-4 pointer-events-none"
    >
      <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 sm:p-5 pointer-events-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 text-start">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg" aria-hidden="true">
                🛡️
              </span>
              <h2 className="font-extrabold text-sm sm:text-base text-slate-900">
                {isAr
                  ? 'نحترم خصوصيتك (قانون حماية البيانات الشخصية المصري ١٥١/٢٠٢٠)'
                  : 'Your Privacy Choices (Egypt PDPL Law 151/2020)'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isAr
                ? 'نستخدم ملفات تعريف الارتباط الأساسية لحفظ سلة المشتريات لمدة ٣٠ يوماً، وبموافقتك فقط نفعّل وحدات قياس الأداء الإعلاني (Meta Pixel و GA4 و TikTok و Snapchat). '
                : 'We use essential storage to keep your guest cart for 30 days. Marketing & analytics pixels (Meta Pixel, GA4, TikTok, Snapchat) remain strictly disabled until you opt in. '}
              <Link href="/pages/privacy-policy" className="underline font-semibold text-slate-900">
                {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </Link>
            </p>

            {showDetails && (
              <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <strong className="text-slate-900">
                    ✅ {isAr ? 'ملفات السلة الأساسية (نشطة دائماً)' : 'Essential Cart Storage (Always Active)'}
                  </strong>
                  <p className="text-slate-500 mt-0.5">
                    {isAr ? 'حفظ السلة واللغة لمدة ٣٠ يوماً بدون تتبع إعلاني.' : '30-day guest cart & language preference.'}
                  </p>
                </div>
                <div>
                  <strong className="text-slate-900">
                    📊 {isAr ? 'بيكسلات التسويق (تتطلب موافقتك)' : 'Marketing Pixels (Gated by Consent)'}
                  </strong>
                  <p className="text-slate-500 mt-0.5">
                    Meta ({storeProfile.pixels.metaPixelId}), GA4 ({storeProfile.pixels.ga4MeasurementId}), TikTok & Snapchat.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowDetails((prev) => !prev)}
              className={`min-h-[48px] px-3 text-xs font-semibold text-slate-600 hover:text-slate-900 underline`}
            >
              {showDetails
                ? isAr
                  ? 'إخفاء التفاصيل'
                  : 'Hide Details'
                : isAr
                  ? 'تفاصيل البيكسل'
                  : 'Pixel Details'}
            </button>

            <button
              type="button"
              onClick={() => setConsentStatus('essential_only')}
              className={`min-h-[48px] px-4 border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-bold ${buttonRadiusClass} transition`}
            >
              {isAr ? 'الضرورية فقط' : 'Essential Only'}
            </button>

            <button
              type="button"
              onClick={() => setConsentStatus('accepted')}
              className={`min-h-[48px] px-5 text-white text-xs sm:text-sm font-bold shadow-md hover:opacity-95 ${buttonRadiusClass} transition`}
              style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
            >
              {isAr ? 'قبول الكل' : 'Accept All'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
