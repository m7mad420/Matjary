'use client';

import React from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store-context';

export default function NotFoundPage() {
  const { locale, activeTheme, buttonRadiusClass } = useStore();
  const isAr = locale === 'ar';

  return (
    <div className="max-w-2xl mx-auto px-4 py-16 sm:py-24 text-center">
      <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 shadow-sm">
        <span className="inline-block px-3.5 py-1 rounded-full bg-slate-100 text-slate-700 font-mono text-xs font-extrabold mb-3">
          404 • NOT FOUND
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
          {isAr ? 'عذراً، الصفحة التي تبحث عنها غير موجودة' : 'Page Not Found'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mb-2 leading-relaxed">
          {isAr
            ? 'ربما تم نقل الرابط أو تغيير اسم المنتج. يمكنك العودة للرئيسية أو البحث في كتالوج المنتجات.'
            : 'The link may have moved or the product URL changed. Return home or browse our catalog below.'}
        </p>
        <p className="text-xs text-slate-400 mb-8">
          {isAr
            ? 'This page could not be found — explore our store products or track your order.'
            : 'هذه الصفحة غير متاحة — تصفح منتجات المتجر أو تتبع حالة طلبك.'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className={`inline-flex items-center justify-center min-h-[50px] px-7 text-white font-extrabold text-sm shadow-md ${buttonRadiusClass}`}
            style={{ backgroundColor: activeTheme.defaultPrimaryColor }}
          >
            {isAr ? 'العودة للرئيسية' : 'Back to Home'}
          </Link>

          <Link
            href="/products"
            className={`inline-flex items-center justify-center min-h-[50px] px-6 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm ${buttonRadiusClass}`}
          >
            {isAr ? 'تصفح المنتجات' : 'Browse Catalog'}
          </Link>

          <Link
            href="/track"
            className={`inline-flex items-center justify-center min-h-[50px] px-6 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm ${buttonRadiusClass}`}
          >
            📦 {isAr ? 'تتبع طلبك' : 'Track Order'}
          </Link>
        </div>
      </div>
    </div>
  );
}
