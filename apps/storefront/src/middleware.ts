import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const host = request.headers.get('host') || '';
  const url = request.nextUrl.clone();

  // Extract subdomain or custom domain
  let tenantSubdomain = 'demo';
  if (host.includes('.matjary.com')) {
    tenantSubdomain = host.split('.')[0];
  } else if (!host.includes('localhost')) {
    tenantSubdomain = host.replace(/:\d+$/, '');
  }

  // Pass tenant header to downstream components
  const response = NextResponse.next();
  response.headers.set('x-tenant-subdomain', tenantSubdomain);
  return response;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};

