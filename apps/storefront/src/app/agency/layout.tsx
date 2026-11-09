import type { Metadata } from 'next';

const baseUrl =
  process.env.NEXT_PUBLIC_STOREFRONT_URL ||
  'https://matjarystorefront-production.up.railway.app';

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    absolute: 'استوديو متجري | تصميم وبرمجة متاجر إلكترونية احترافية تضاعف مبيعاتك',
  },
  description:
    'صمم متجرك الإلكتروني بأعلى معايير السرعة والأناقة لمضاعفة مبيعاتك وأرباحك. ربط فوري مع إنستاباي وبوسطة للشحن لكافة المحافظات، وبدون أي عمولات مبيعات مدى الحياة. احجز استشارتك المجانية الآن.',
  alternates: {
    canonical: '/agency',
  },
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    alternateLocale: ['en_US'],
    siteName: 'استوديو متجري — Matjary Studio',
    title: 'استوديو متجري | تصميم وبرمجة متاجر إلكترونية احترافية تضاعف مبيعاتك',
    description:
      'صمم متجرك الإلكتروني بأعلى معايير السرعة والأناقة لمضاعفة مبيعاتك وأرباحك. ربط فوري مع إنستاباي وبوسطة للشحن لكافة المحافظات، وبدون أي عمولات مبيعات مدى الحياة. احجز استشارتك المجانية الآن.',
    url: `${baseUrl}/agency`,
    images: [
      {
        url: `${baseUrl}/agency-og.png`,
        width: 1200,
        height: 630,
        alt: 'استوديو متجري | تصميم وبرمجة متاجر إلكترونية احترافية',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'استوديو متجري | تصميم وبرمجة متاجر إلكترونية احترافية تضاعف مبيعاتك',
    description:
      'صمم متجرك الإلكتروني بأعلى معايير السرعة والأناقة لمضاعفة مبيعاتك وأرباحك. ربط فوري مع إنستاباي وبوسطة للشحن وبدون أي عمولات مبيعات.',
    images: [`${baseUrl}/agency-og.png`],
  },
};

export default function AgencyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

