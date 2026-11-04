"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantContextMiddleware = void 0;
const common_1 = require("@nestjs/common");
const database_service_js_1 = require("../core/database.service.js");
const types_js_1 = require("../core/types.js");
let TenantContextMiddleware = class TenantContextMiddleware {
    database;
    constructor(database) {
        this.database = database;
    }
    use(req, _res, next) {
        const headerStoreId = (0, types_js_1.getHeader)(req, 'x-store-id');
        const querySubdomain = req.query?.subdomain || req.query?.store;
        const headerSubdomain = (0, types_js_1.getHeader)(req, 'x-store-subdomain') || (0, types_js_1.getHeader)(req, 'x-tenant-subdomain') || querySubdomain;
        const host = (0, types_js_1.getHeader)(req, 'host');
        const authHeader = (0, types_js_1.getHeader)(req, 'authorization');
        const bearerToken = authHeader && authHeader.toLowerCase().startsWith('bearer ')
            ? authHeader.slice(7).trim()
            : (0, types_js_1.getHeader)(req, 'x-session-token');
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
};
exports.TenantContextMiddleware = TenantContextMiddleware;
exports.TenantContextMiddleware = TenantContextMiddleware = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService])
], TenantContextMiddleware);
//# sourceMappingURL=tenant-context.middleware.js.map