import type { PredefinedRole } from '@matjary/schemas';
import type { AdminRole } from './types.js';
export declare const IS_PUBLIC_KEY = "matjary:isPublic";
export declare const PERMISSIONS_KEY = "matjary:permissions";
export declare const OWNER_OR_ADMIN_KEY = "matjary:ownerOrAdminOnly";
export declare const ADMIN_ROLES_KEY = "matjary:adminRoles";
export declare const Public: () => import("@nestjs/common").CustomDecorator<string>;
export declare const RequirePermissions: (...permissions: string[]) => import("@nestjs/common").CustomDecorator<string>;
export declare const OwnerOrAdminOnly: () => import("@nestjs/common").CustomDecorator<string>;
export declare const AdminRoles: (...roles: AdminRole[]) => import("@nestjs/common").CustomDecorator<string>;
/**
 * Default granular permissions for predefined staff roles (FR-ACC-002, FR-ACC-003).
 * Sensitive actions (billing, settings:edit/delete, staff:create/edit/delete) are restricted to Owner & Admin.
 */
export declare const ROLE_DEFAULT_PERMISSIONS: Record<PredefinedRole, string[]>;
//# sourceMappingURL=auth.decorators.d.ts.map