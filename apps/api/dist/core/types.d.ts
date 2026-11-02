import { HttpException } from '@nestjs/common';
import type { DbSession, DbStoreMember, DbUser } from '@matjary/database';
export interface SafeParseSchema<T> {
    safeParse(data: unknown): {
        success: true;
        data: T;
    } | {
        success: false;
        error: {
            issues: Array<{
                path: Array<PropertyKey>;
                message: string;
            }>;
        };
    };
}
export type AdminRole = 'super_admin' | 'support' | 'finance' | 'compliance';
export interface AdminPrincipal {
    id: string;
    email: string;
    role: AdminRole;
    twoFactorVerified: boolean;
}
export interface ApiRequest {
    headers: Record<string, string | string[] | undefined>;
    storeId?: string;
    user?: DbUser;
    session?: DbSession;
    member?: DbStoreMember;
    admin?: AdminPrincipal;
    ip?: string;
    method?: string;
    url?: string;
    query?: Record<string, string | undefined>;
    params?: Record<string, string | undefined>;
    body?: unknown;
}
export type NextFn = (err?: unknown) => void;
export declare class UpgradeRequiredException extends HttpException {
    readonly code = "PLAN_UPGRADE_REQUIRED";
    readonly currentPlan: string;
    readonly featureOrLimit: string;
    readonly recommendedPlan: string;
    constructor(params: {
        currentPlan: string;
        featureOrLimit: string;
        recommendedPlan: 'starter' | 'growth' | 'pro';
        messageAr: string;
        messageEn: string;
    });
}
export declare function validateWithZod<T>(schema: SafeParseSchema<T>, payload: unknown): T;
/**
 * Adaptive password hashing using Node crypto.scryptSync with random 16-byte salt (NFR-SEC-001).
 */
export declare function hashPassword(password: string): string;
/**
 * Timing-safe password verification against scrypt hash (NFR-SEC-001).
 */
export declare function verifyPassword(password: string, storedHash: string): boolean;
export declare function getHeader(req: ApiRequest, name: string): string | undefined;
//# sourceMappingURL=types.d.ts.map