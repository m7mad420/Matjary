'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CatalogExplorer } from '@/components/CatalogExplorer';
import { useStore } from '@/lib/store-context';

export default function CollectionOrCategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === 'string' ? params.slug : '';
  const { locale, collections, categories, storeProfile } = useStore();
  const isAr = locale === 'ar';

  const matchedCollection = collections.find((c) => c.slug === slug);
  const matchedCategory = categories.find((c) => c.slug === slug || c.id === slug);

  React.useEffect(() => {
    const businessName = isAr
      ? (storeProfile.nameAr || storeProfile.nameEn || 'متجري')
      : (storeProfile.nameEn || storeProfile.nameAr || 'Matjary');
    const catName = matchedCollection
      ? (isAr ? matchedCollection.titleAr : (matchedCollection.titleEn || matchedCollection.titleAr))
      : matchedCategory
        ? (isAr ? matchedCategory.nameAr : (matchedCategory.nameEn || matchedCategory.nameAr))
        : '';
    if (catName && typeof document !== 'undefined') {
      document.title = `${catName} | ${businessName}`;
    }
  }, [matchedCollection, matchedCategory, isAr, storeProfile.nameAr, storeProfile.nameEn]);

  if (!matchedCollection && !matchedCategory) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <span className="text-5xl block mb-4" aria-hidden="true">
          🗂️
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mb-2">
          {isAr ? 'لم يتم العثور على هذه المجموعة' : 'Collection Not Found'}
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          {isAr
            ? 'قد يكون الرابط قد تغير. يمكنك تصفح جميع المنتجات المتاحة في المتجر.'
            : 'This collection link may have changed. Browse all available products below.'}
        </p>
        <Link
          href="/products"
          className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-xl bg-slate-900 text-white font-bold text-sm"
        >
          {isAr ? 'تصفح جميع المنتجات' : 'Browse All Products'}
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Breadcrumb */}
      <nav
        aria-label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 text-xs font-semibold text-slate-500 flex items-center gap-2"
      >
        <Link href="/" className="hover:text-slate-900">
          {isAr ? 'الرئيسية' : 'Home'}
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-slate-900">
          {isAr ? 'المنتجات' : 'Products'}
        </Link>
        <span>/</span>
        <span className="text-slate-900">
          {matchedCollection
            ? isAr
              ? matchedCollection.titleAr
              : matchedCollection.titleEn
            : isAr
              ? matchedCategory?.nameAr
              : matchedCategory?.nameEn}
        </span>
      </nav>

      {matchedCollection ? (
        <CatalogExplorer
          titleAr={matchedCollection.titleAr}
          titleEn={matchedCollection.titleEn}
          subtitleAr={matchedCollection.subtitleAr}
          subtitleEn={matchedCollection.subtitleEn}
          badgeAr={matchedCollection.badgeAr}
          badgeEn={matchedCollection.badgeEn}
          scopedCollectionSlug={matchedCollection.slug}
        />
      ) : (
        <CatalogExplorer
          titleAr={matchedCategory!.nameAr}
          titleEn={matchedCategory!.nameEn}
          subtitleAr={matchedCategory!.descriptionAr}
          subtitleEn={matchedCategory!.descriptionEn}
          badgeAr={`${matchedCategory!.icon} قسم المتجر`}
          badgeEn={`${matchedCategory!.icon} Category`}
          initialCategoryId={matchedCategory!.id}
        />
      )}
    </div>
  );
}
