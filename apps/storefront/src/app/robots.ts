import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3000').replace(
    /\/$/,
    '',
  );

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/products/', '/collections/', '/pages/', '/search'],
        disallow: ['/cart', '/checkout', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
