import { NestMiddleware } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import { type ApiRequest, type NextFn } from '../core/types.js';
export type TenantRequest = ApiRequest;
export declare class TenantContextMiddleware implements NestMiddleware {
    private readonly database;
    constructor(database: DatabaseService);
    use(req: ApiRequest, _res: unknown, next: NextFn): void;
}
//# sourceMappingURL=tenant-context.middleware.d.ts.map