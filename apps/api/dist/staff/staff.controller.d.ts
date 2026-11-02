import type { ApiRequest } from '../core/types.js';
import { StaffService } from './staff.service.js';
export declare class StaffController {
    private readonly staff;
    constructor(staff: StaffService);
    listStaff(req: ApiRequest): {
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
    listRoles(req: ApiRequest): {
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
    createCustomRole(req: ApiRequest, body: unknown): import("@matjary/database").DbCustomRole;
    inviteStaff(req: ApiRequest, body: unknown): Promise<{
        member: import("@matjary/database").DbStoreMember;
        user: {
            id: string;
            name: string;
            email: string | undefined;
            phone: string;
        };
    }>;
    acceptInvite(req: ApiRequest, memberId: string, body: {
        password?: string;
    }): import("@matjary/database").DbStoreMember;
    updateRole(req: ApiRequest, memberId: string, body: {
        role: string;
        permissions?: string[];
    }): import("@matjary/database").DbStoreMember;
    deactivate(req: ApiRequest, memberId: string): {
        memberId: string;
        status: "deactivated";
        revokedSessionsCount: number;
    };
    getAuditLogs(req: ApiRequest, actorId?: string, entity?: string, action?: string): import("@matjary/database").DbAuditLog[];
}
//# sourceMappingURL=staff.controller.d.ts.map