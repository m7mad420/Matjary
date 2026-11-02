import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const host = request.headers.get('host') || '';

  // Extract subdomain or custom domain for multi-tenant storefront routing
  let tenantSubdomain = 'anaka';
  if (host.includes('.matjary.com')) {
    tenantSubdomain = host.split('.')[0] || 'anaka';
  } else if (!host.includes('localhost') && !host.startsWith('127.0.0.1')) {
    tenantSubdomain = host.replace(/:\d+$/, '') || 'anaka';
  }

  // Pass tenant header to downstream components & API calls
  const response = NextResponse.next();
  response.headers.set('x-tenant-subdomain', tenantSubdomain);
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|status.html|sitemap.xml|robots.txt).*)'],
};
