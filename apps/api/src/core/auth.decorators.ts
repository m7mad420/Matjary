import { SetMetadata } from '@nestjs/common';
import type { PredefinedRole } from '@matjary/schemas';
import type { AdminRole } from './types.js';

export const IS_PUBLIC_KEY = 'matjary:isPublic';
export const PERMISSIONS_KEY = 'matjary:permissions';
export const OWNER_OR_ADMIN_KEY = 'matjary:ownerOrAdminOnly';
export const ADMIN_ROLES_KEY = 'matjary:adminRoles';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const RequirePermissions = (...permissions: string[]) => SetMetadata(PERMISSIONS_KEY, permissions);
export const OwnerOrAdminOnly = () => SetMetadata(OWNER_OR_ADMIN_KEY, true);
export const AdminRoles = (...roles: AdminRole[]) => SetMetadata(ADMIN_ROLES_KEY, roles);

/**
 * Default granular permissions for predefined staff roles (FR-ACC-002, FR-ACC-003).
 * Sensitive actions (billing, settings:edit/delete, staff:create/edit/delete) are restricted to Owner & Admin.
 */
export const ROLE_DEFAULT_PERMISSIONS: Record<PredefinedRole, string[]> = {
  owner: ['*'],
  admin: ['*'],
  order_manager: [
    'orders:view',
    'orders:create',
    'orders:edit',
    'shipping:view',
    'shipping:create',
    'shipping:edit',
    'customers:view',
    'products:view',
    'inventory:view',
  ],
  inventory_manager: [
    'products:view',
    'products:create',
    'products:edit',
    'inventory:view',
    'inventory:create',
    'inventory:edit',
    'orders:view',
  ],
  marketing: [
    'marketing:view',
    'marketing:create',
    'marketing:edit',
    'marketing:delete',
    'whatsapp:view',
    'whatsapp:create',
    'whatsapp:edit',
    'analytics:view',
    'customers:view',
    'storefront:view',
    'storefront:edit',
  ],
  support_agent: [
    'orders:view',
    'orders:create',
    'orders:edit',
    'customers:view',
    'customers:create',
    'customers:edit',
    'whatsapp:view',
    'whatsapp:create',
    'products:view',
  ],
};
