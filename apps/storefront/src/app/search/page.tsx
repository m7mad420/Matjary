'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CatalogExplorer } from '@/components/CatalogExplorer';
import { useStore } from '@/lib/store-context';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const { locale } = useStore();
  const isAr = locale === 'ar';

  return (
    <CatalogExplorer
      titleAr={q ? `نتائج البحث عن: "${q}"` : 'البحث الذكي في المتجر'}
      titleEn={q ? `Search Results for: "${q}"` : 'Smart Arabic-Aware Store Search'}
      subtitleAr="يدعم البحث الذكي مطابقة الحروف العربية (أ / إ / آ / ا، ة / ه، ى / ي) والتسامح مع الأخطاء الإملائية (مثل كتابة قميس بدلاً من قميص)."
      subtitleEn="Supports Arabic character normalization (Alef/Hamza, Taa Marbuta, Diacritics) and typo-tolerant matching."
      badgeAr={isAr ? '🔍 محرك بحث عربي ذكي' : '🔍 Typo-Tolerant Search'}
      badgeEn="🔍 Typo-Tolerant Search"
      initialQuery={q}
      showSearchExamples={true}
    />
  );
}

export default function SearchResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
          جاري تحميل نتائج البحث...
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
