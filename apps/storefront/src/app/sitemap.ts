import type { MetadataRoute } from 'next';
import { LEGAL_PAGE_TEMPLATES } from '@matjary/themes';
import { DEMO_CATEGORIES, DEMO_COLLECTIONS, DEMO_PRODUCTS } from '@/lib/demo-catalog';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3000').replace(
    /\/$/,
    '',
  );
  const now = new Date();

  const buildEntry = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'daily',
  ): MetadataRoute.Sitemap[number] => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
    alternates: {
      languages: {
        'ar-EG': `${baseUrl}${path}?lang=ar`,
        'en-US': `${baseUrl}${path}?lang=en`,
      },
    },
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    buildEntry('/', 1.0, 'daily'),
    buildEntry('/products', 0.95, 'daily'),
    buildEntry('/search', 0.7, 'weekly'),
    buildEntry('/track', 0.8, 'weekly'),
    buildEntry('/pages/about', 0.6, 'monthly'),
    buildEntry('/pages/faq', 0.7, 'monthly'),
    buildEntry('/pages/contact', 0.6, 'monthly'),
  ];

  const legalRoutes = LEGAL_PAGE_TEMPLATES.map((tpl) =>
    buildEntry(`/pages/${tpl.slug}`, 0.5, 'monthly'),
  );

  const collectionRoutes = DEMO_COLLECTIONS.map((col) =>
    buildEntry(`/collections/${col.slug}`, 0.85, 'daily'),
  );

  const categoryRoutes = DEMO_CATEGORIES.map((cat) =>
    buildEntry(`/collections/${cat.slug}`, 0.85, 'daily'),
  );

  const productRoutes = DEMO_PRODUCTS.filter((p) => p.status === 'active').map((prod) =>
    buildEntry(`/products/${prod.slug}`, 0.9, 'daily'),
  );

  return [
    ...staticRoutes,
    ...collectionRoutes,
    ...categoryRoutes,
    ...productRoutes,
    ...legalRoutes,
  ];
}
