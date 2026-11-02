"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROLE_DEFAULT_PERMISSIONS = exports.AdminRoles = exports.OwnerOrAdminOnly = exports.RequirePermissions = exports.Public = exports.ADMIN_ROLES_KEY = exports.OWNER_OR_ADMIN_KEY = exports.PERMISSIONS_KEY = exports.IS_PUBLIC_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.IS_PUBLIC_KEY = 'matjary:isPublic';
exports.PERMISSIONS_KEY = 'matjary:permissions';
exports.OWNER_OR_ADMIN_KEY = 'matjary:ownerOrAdminOnly';
exports.ADMIN_ROLES_KEY = 'matjary:adminRoles';
const Public = () => (0, common_1.SetMetadata)(exports.IS_PUBLIC_KEY, true);
exports.Public = Public;
const RequirePermissions = (...permissions) => (0, common_1.SetMetadata)(exports.PERMISSIONS_KEY, permissions);
exports.RequirePermissions = RequirePermissions;
const OwnerOrAdminOnly = () => (0, common_1.SetMetadata)(exports.OWNER_OR_ADMIN_KEY, true);
exports.OwnerOrAdminOnly = OwnerOrAdminOnly;
const AdminRoles = (...roles) => (0, common_1.SetMetadata)(exports.ADMIN_ROLES_KEY, roles);
exports.AdminRoles = AdminRoles;
/**
 * Default granular permissions for predefined staff roles (FR-ACC-002, FR-ACC-003).
 * Sensitive actions (billing, settings:edit/delete, staff:create/edit/delete) are restricted to Owner & Admin.
 */
exports.ROLE_DEFAULT_PERMISSIONS = {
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
//# sourceMappingURL=auth.decorators.js.map