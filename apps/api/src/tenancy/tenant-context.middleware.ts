import { Injectable, NestMiddleware } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import { getHeader, type ApiRequest, type NextFn } from '../core/types.js';

export type TenantRequest = ApiRequest;

@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  constructor(private readonly database: DatabaseService) {}

  use(req: ApiRequest, _res: unknown, next: NextFn): void {
    const headerStoreId = getHeader(req, 'x-store-id');
    const querySubdomain = (req as any).query?.subdomain || (req as any).query?.store;
    const headerSubdomain =
      getHeader(req, 'x-store-subdomain') || getHeader(req, 'x-tenant-subdomain') || querySubdomain;
    const host = getHeader(req, 'host');
    const authHeader = getHeader(req, 'authorization');
    const bearerToken =
      authHeader && authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : getHeader(req, 'x-session-token');

    const resolved = this.database.resolveStoreId({
      headerStoreId,
      headerSubdomain,
      host,
      bearerToken,
    });

    if (resolved) {
      req.storeId = resolved;
    }

    next();
  }
}
