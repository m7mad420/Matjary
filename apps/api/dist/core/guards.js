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
exports.PlatformAdminGuard = exports.RbacGuard = exports.AuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const schemas_1 = require("@matjary/schemas");
const database_service_js_1 = require("./database.service.js");
const auth_decorators_js_1 = require("./auth.decorators.js");
const types_js_1 = require("./types.js");
let AuthGuard = class AuthGuard {
    database;
    reflector;
    constructor(database, reflector) {
        this.database = database;
        this.reflector = reflector;
    }
    canActivate(context) {
        const isPublic = this.reflector.getAllAndOverride(auth_decorators_js_1.IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        const req = context.switchToHttp().getRequest();
        const token = this.extractToken(req);
        if (!token) {
            if (isPublic)
                return true;
            throw new common_1.UnauthorizedException('Authentication token required');
        }
        const session = this.database.db.sessions.get(token);
        if (!session || session.revoked) {
            if (isPublic)
                return true;
            throw new common_1.UnauthorizedException('Session is invalid or has been revoked');
        }
        if (session.expiresAt <= Date.now()) {
            session.revoked = true;
            if (isPublic)
                return true;
            throw new common_1.UnauthorizedException('Session has expired');
        }
        const user = this.database.db.users.get(session.userId);
        if (!user) {
            throw new common_1.UnauthorizedException('Authenticated user not found');
        }
        req.session = session;
        req.user = user;
        if (!req.storeId && session.storeId) {
            req.storeId = session.storeId;
        }
        if (req.storeId) {
            const storeMembers = Array.from(this.database.db.members.values()).filter((m) => m.storeId === req.storeId && m.userId === user.id);
            const member = storeMembers[0];
            if (member) {
                if (member.status === 'deactivated') {
                    throw new common_1.ForbiddenException('Staff member account has been deactivated');
                }
                req.member = member;
            }
        }
        return true;
    }
    extractToken(req) {
        const authHeader = (0, types_js_1.getHeader)(req, 'authorization');
        if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
            return authHeader.slice(7).trim();
        }
        return (0, types_js_1.getHeader)(req, 'x-session-token');
    }
};
exports.AuthGuard = AuthGuard;
exports.AuthGuard = AuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        core_1.Reflector])
], AuthGuard);
let RbacGuard = class RbacGuard {
    database;
    reflector;
    constructor(database, reflector) {
        this.database = database;
        this.reflector = reflector;
    }
    canActivate(context) {
        const isPublic = this.reflector.getAllAndOverride(auth_decorators_js_1.IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (isPublic) {
            return true;
        }
        const req = context.switchToHttp().getRequest();
        const requiredPerms = this.reflector.getAllAndOverride(auth_decorators_js_1.PERMISSIONS_KEY, [
            context.getHandler(),
            context.getClass(),
        ]) ?? [];
        const ownerOrAdminOnly = this.reflector.getAllAndOverride(auth_decorators_js_1.OWNER_OR_ADMIN_KEY, [
            context.getHandler(),
            context.getClass(),
        ]) ?? false;
        if (!ownerOrAdminOnly && requiredPerms.length === 0) {
            return true;
        }
        if (!req.user) {
            throw new common_1.UnauthorizedException('User authentication required');
        }
        if (!req.storeId) {
            throw new common_1.ForbiddenException('Missing tenant store context');
        }
        let member = req.member;
        if (!member || member.storeId !== req.storeId) {
            member = Array.from(this.database.db.members.values()).find((m) => m.storeId === req.storeId && m.userId === req.user.id);
            req.member = member;
        }
        if (!member) {
            throw new common_1.ForbiddenException('User is not a member of this store');
        }
        if (member.status !== 'active') {
            throw new common_1.ForbiddenException(`Store membership is not active (status=${member.status})`);
        }
        const isOwnerOrAdmin = member.role === 'owner' || member.role === 'admin';
        if (ownerOrAdminOnly && !isOwnerOrAdmin) {
            throw new common_1.ForbiddenException('Sensitive action restricted to Store Owner or Admin (FR-ACC-003)');
        }
        // Check if any required permission is sensitive (FR-ACC-003)
        const hasSensitive = requiredPerms.some((p) => schemas_1.SensitivePermissions.includes(p));
        if (hasSensitive && !isOwnerOrAdmin) {
            throw new common_1.ForbiddenException('Sensitive permission restricted to Store Owner or Admin (FR-ACC-003)');
        }
        const effective = this.resolveEffectivePermissions(req.storeId, member.role, member.permissions);
        if (effective.includes('*')) {
            return true;
        }
        for (const reqPerm of requiredPerms) {
            const [mod] = reqPerm.split(':');
            if (!effective.includes(reqPerm) && !effective.includes(`${mod}:*`)) {
                throw new common_1.ForbiddenException(`Missing required permission: ${reqPerm}`);
            }
        }
        return true;
    }
    resolveEffectivePermissions(storeId, role, explicitPermissions) {
        const set = new Set(explicitPermissions);
        if (role in auth_decorators_js_1.ROLE_DEFAULT_PERMISSIONS) {
            for (const p of auth_decorators_js_1.ROLE_DEFAULT_PERMISSIONS[role]) {
                set.add(p);
            }
        }
        else {
            const custom = Array.from(this.database.db.customRoles.values()).find((r) => r.storeId === storeId && r.name === role);
            if (custom) {
                for (const p of custom.permissions) {
                    set.add(p);
                }
            }
        }
        return Array.from(set);
    }
};
exports.RbacGuard = RbacGuard;
exports.RbacGuard = RbacGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        core_1.Reflector])
], RbacGuard);
/**
 * Platform Admin Console Guard enforcing SSO/Token + 2FA + optional IP Allowlist + Admin RBAC (FR-ADM-010).
 */
let PlatformAdminGuard = class PlatformAdminGuard {
    database;
    reflector;
    validAdminTokens = new Map([
        ['matjary-super-admin-token', { id: 'admin-001', email: 'superadmin@matjary.com', role: 'super_admin' }],
        ['matjary-support-admin-token', { id: 'admin-002', email: 'support@matjary.com', role: 'support' }],
        ['matjary-finance-admin-token', { id: 'admin-003', email: 'finance@matjary.com', role: 'finance' }],
        ['matjary-compliance-admin-token', { id: 'admin-004', email: 'compliance@matjary.com', role: 'compliance' }],
    ]);
    constructor(database, reflector) {
        this.database = database;
        this.reflector = reflector;
    }
    canActivate(context) {
        const req = context.switchToHttp().getRequest();
        const adminToken = (0, types_js_1.getHeader)(req, 'x-admin-token');
        const twoFactorCode = (0, types_js_1.getHeader)(req, 'x-admin-2fa-code');
        const clientIp = (0, types_js_1.getHeader)(req, 'x-forwarded-for')?.split(',')[0]?.trim() || req.ip || '127.0.0.1';
        if (!adminToken || !this.validAdminTokens.has(adminToken)) {
            throw new common_1.UnauthorizedException('Valid platform admin token required');
        }
        // Enforce mandatory 2FA verification (FR-ADM-010)
        if (!twoFactorCode || twoFactorCode !== this.database.globalConfig.adminTwoFactorSecretCode) {
            throw new common_1.UnauthorizedException('Platform Admin 2FA verification required (invalid or missing x-admin-2fa-code)');
        }
        // Enforce optional IP allowlist (FR-ADM-010)
        const allowlist = this.database.globalConfig.adminIpAllowlist;
        if (allowlist.length > 0 && !allowlist.includes(clientIp)) {
            throw new common_1.ForbiddenException(`Admin access denied from IP ${clientIp}`);
        }
        const adminInfo = this.validAdminTokens.get(adminToken);
        const allowedRoles = this.reflector.getAllAndOverride(auth_decorators_js_1.ADMIN_ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]) ?? [];
        if (allowedRoles.length > 0 && adminInfo.role !== 'super_admin' && !allowedRoles.includes(adminInfo.role)) {
            throw new common_1.ForbiddenException(`Admin role '${adminInfo.role}' lacks access to this operation`);
        }
        req.admin = {
            ...adminInfo,
            twoFactorVerified: true,
        };
        return true;
    }
};
exports.PlatformAdminGuard = PlatformAdminGuard;
exports.PlatformAdminGuard = PlatformAdminGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        core_1.Reflector])
], PlatformAdminGuard);
//# sourceMappingURL=guards.js.map