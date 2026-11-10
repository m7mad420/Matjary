import type { Metadata } from 'next';
import './globals.css';
import { StorefrontShell } from '@/components/StorefrontShell';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_STOREFRONT_URL || 'https://matjarystorefront-production.up.railway.app'),
  title: {
    default: 'متجري | Matjary — منصة التجارة الإلكترونية المصرية',
    template: '%s | متجري — Matjary',
  },
  description:
    'تسوق أفضل المنتجات مع التوصيل لجميع محافظات مصر الـ 27 والدفع عند الاستلام أو عبر البطاقات البنكية وإنستاباي والمحافظ الإلكترونية.',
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
    siteName: 'منصة متجري — Matjary Storefront',
    title: 'متجري | منصة التجارة والتسوق الإلكتروني في مصر',
    description:
      'معاينة ودفع عند الاستلام (COD)، بطاقات Paymob وميزة، فودافون كاش وإنستاباي مع سياسة استبدال واسترجاع 14 يوماً.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'متجري | Matjary Store',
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
