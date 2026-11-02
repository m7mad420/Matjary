'use client';

import React from 'react';
import { CatalogExplorer } from '@/components/CatalogExplorer';

export default function ProductsCatalogPage() {
  return (
    <CatalogExplorer
      titleAr="جميع منتجات المتجر"
      titleEn="All Store Products"
      subtitleAr="تصفح التشكيلة الكاملة بالأسعار شاملة الضريبة بالجنيه المصري، مع التوصيل السريع لجميع المحافظات الـ ٢٧."
      subtitleEn="Explore our full catalog in EGP inclusive of VAT, with fast delivery across all 27 Egyptian governorates."
      badgeAr="كتالوج المتجر"
      badgeEn="Full Catalog"
    />
  );
}
