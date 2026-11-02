import type { DbCustomRole, DbStoreMember } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
export declare class StaffService {
    private readonly database;
    private readonly entitlements;
    constructor(database: DatabaseService, entitlements: EntitlementsService);
    listRoles(storeId: string): {
        predefined: {
            name: "owner" | "admin" | "order_manager" | "inventory_manager" | "marketing" | "support_agent";
            type: "predefined";
            permissions: string[];
        }[];
        custom: {
            id: string;
            name: string;
            type: "custom";
            permissions: string[];
        }[];
    };
    createCustomRole(storeId: string, actorId: string, rawInput: unknown): DbCustomRole;
    /**
     * Invites a staff member subject to plan limits (FR-ACC-001, FR-ACC-002).
     */
    inviteStaff(storeId: string, actorId: string, rawInput: unknown, options?: {
        autoActivate?: boolean;
        initialPassword?: string;
    }): Promise<{
        member: DbStoreMember;
        user: {
            id: string;
            name: string;
            email: string | undefined;
            phone: string;
        };
    }>;
    acceptInvitation(storeId: string, memberId: string, password?: string): DbStoreMember;
    updateStaffRole(storeId: string, actorId: string, memberId: string, newRole: string, explicitPermissions?: string[]): DbStoreMember;
    /**
     * Instant staff deactivation terminating all active sessions immediately (FR-ACC-005).
     */
    deactivateStaff(storeId: string, actorId: string, memberId: string): {
        memberId: string;
        status: "deactivated";
        revokedSessionsCount: number;
    };
    listStaff(storeId: string): {
        user: {
            id: string;
            name: string;
            email: string | undefined;
            phone: string;
        } | undefined;
        id: string;
        storeId: string;
        userId: string;
        role: string;
        permissions: string[];
        status: "invited" | "active" | "deactivated";
        createdAt: string;
    }[];
    /**
     * Immutable activity / audit log queryable by Owner/Admin (FR-ACC-004).
     */
    queryAuditLogs(storeId: string, filters?: {
        actorId?: string;
        entity?: string;
        action?: string;
        limit?: number;
    }): import("@matjary/database").DbAuditLog[];
    private resolveRolePermissions;
    private findExistingUser;
}
//# sourceMappingURL=staff.service.d.ts.map