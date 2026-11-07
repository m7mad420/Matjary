import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DatabaseService } from './database.service.js';
export declare class AuthGuard implements CanActivate {
    private readonly database;
    private readonly reflector;
    constructor(database: DatabaseService, reflector: Reflector);
    canActivate(context: ExecutionContext): boolean;
    private extractToken;
}
export declare class RbacGuard implements CanActivate {
    private readonly database;
    private readonly reflector;
    constructor(database: DatabaseService, reflector: Reflector);
    canActivate(context: ExecutionContext): boolean;
    resolveEffectivePermissions(storeId: string, role: string, explicitPermissions: string[]): string[];
}
export declare function verifyTotpCode(secretBase32: string, candidateCode: string, nowMs?: number): boolean;
/**
 * Platform Admin Console Guard enforcing SSO/Token + TOTP 2FA + optional IP Allowlist + Admin RBAC (FR-ADM-010).
 */
export declare class PlatformAdminGuard implements CanActivate {
    private readonly database;
    private readonly reflector;
    constructor(database: DatabaseService, reflector: Reflector);
    private resolveValidAdminTokens;
    private extractAdminToken;
    private verifyAdminTwoFactor;
    canActivate(context: ExecutionContext): boolean;
}
//# sourceMappingURL=guards.d.ts.map