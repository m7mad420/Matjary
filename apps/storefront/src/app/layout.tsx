import type { Metadata } from 'next';
import './globals.css';
import { StorefrontShell } from '@/components/StorefrontShell';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3000'),
  title: {
    default: 'متجر الأناقة المصرية | Anaka Store — Powered by Matjary',
    template: '%s | متجر الأناقة المصرية — Matjary',
  },
  description:
    'تسوق أحدث تشكيلات القطن المصري والمشغولات اليدوية والإلكترونيات ومنتجات العناية مع التوصيل لجميع محافظات مصر الـ 27 والدفع عند الاستلام أو عبر Paymob وإنستاباي.',
  alternates: {
    canonical: '/',
    languages: {
      'ar-EG': '/?lang=ar',
      'en-US': '/?lang=en',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    alternateLocale: ['en_US'],
    siteName: 'متجر الأناقة المصرية — Matjary Storefront',
    title: 'متجر الأناقة المصرية | تسوق أونلاين مع التوصيل لجميع محافظات مصر',
    description:
      'معاينة ودفع عند الاستلام (COD)، بطاقات Paymob وميزة، فودافون كاش وإنستاباي مع سياسة استبدال واسترجاع 14 يوماً.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'متجر الأناقة المصرية | Anaka Store',
    description: 'تسوق أونلاين بسهولة وأمان في مصر — مشغل بواسطة منصة متجري (Matjary).',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <StorefrontShell>{children}</StorefrontShell>
      </body>
    </html>
  );
}
