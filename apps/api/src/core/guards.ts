import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SensitivePermissions, type PermissionKey } from '@matjary/schemas';
import { DatabaseService } from './database.service.js';
import {
  ADMIN_ROLES_KEY,
  IS_PUBLIC_KEY,
  OWNER_OR_ADMIN_KEY,
  PERMISSIONS_KEY,
  ROLE_DEFAULT_PERMISSIONS,
} from './auth.decorators.js';
import { getHeader, type AdminRole, type ApiRequest } from './types.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly database: DatabaseService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const req = context.switchToHttp().getRequest<ApiRequest>();
    const token = this.extractToken(req);

    if (!token) {
      if (isPublic) return true;
      throw new UnauthorizedException('Authentication token required');
    }

    const session = this.database.db.sessions.get(token);
    if (!session || session.revoked) {
      if (isPublic) return true;
      throw new UnauthorizedException('Session is invalid or has been revoked');
    }
    if (session.expiresAt <= Date.now()) {
      session.revoked = true;
      if (isPublic) return true;
      throw new UnauthorizedException('Session has expired');
    }

    const user = this.database.db.users.get(session.userId);
    if (!user) {
      throw new UnauthorizedException('Authenticated user not found');
    }

    req.session = session;
    req.user = user;

    if (!req.storeId && session.storeId) {
      req.storeId = session.storeId;
    }

    if (req.storeId) {
      const storeMembers = Array.from(this.database.db.members.values()).filter(
        (m) => m.storeId === req.storeId && m.userId === user.id,
      );
      const member = storeMembers[0];
      if (member) {
        if (member.status === 'deactivated') {
          throw new ForbiddenException('Staff member account has been deactivated');
        }
        req.member = member;
      }
    }

    return true;
  }

  private extractToken(req: ApiRequest): string | undefined {
    const authHeader = getHeader(req, 'authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      return authHeader.slice(7).trim();
    }
    return getHeader(req, 'x-session-token');
  }
}

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly database: DatabaseService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const req = context.switchToHttp().getRequest<ApiRequest>();
    const requiredPerms =
      this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    const ownerOrAdminOnly =
      this.reflector.getAllAndOverride<boolean>(OWNER_OR_ADMIN_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    if (!ownerOrAdminOnly && requiredPerms.length === 0) {
      return true;
    }

    if (!req.user) {
      throw new UnauthorizedException('User authentication required');
    }
    if (!req.storeId) {
      throw new ForbiddenException('Missing tenant store context');
    }

    let member = req.member;
    if (!member || member.storeId !== req.storeId) {
      member = Array.from(this.database.db.members.values()).find(
        (m) => m.storeId === req.storeId && m.userId === req.user!.id,
      );
      req.member = member;
    }

    if (!member) {
      throw new ForbiddenException('User is not a member of this store');
    }
    if (member.status !== 'active') {
      throw new ForbiddenException(`Store membership is not active (status=${member.status})`);
    }

    const isOwnerOrAdmin = member.role === 'owner' || member.role === 'admin';
    if (ownerOrAdminOnly && !isOwnerOrAdmin) {
      throw new ForbiddenException('Sensitive action restricted to Store Owner or Admin (FR-ACC-003)');
    }

    // Check if any required permission is sensitive (FR-ACC-003)
    const hasSensitive = requiredPerms.some((p) =>
      SensitivePermissions.includes(p as PermissionKey),
    );
    if (hasSensitive && !isOwnerOrAdmin) {
      throw new ForbiddenException('Sensitive permission restricted to Store Owner or Admin (FR-ACC-003)');
    }

    const effective = this.resolveEffectivePermissions(req.storeId, member.role, member.permissions);
    if (effective.includes('*')) {
      return true;
    }

    for (const reqPerm of requiredPerms) {
      const [mod] = reqPerm.split(':');
      if (!effective.includes(reqPerm) && !effective.includes(`${mod}:*`)) {
        throw new ForbiddenException(`Missing required permission: ${reqPerm}`);
      }
    }

    return true;
  }

  resolveEffectivePermissions(storeId: string, role: string, explicitPermissions: string[]): string[] {
    const set = new Set<string>(explicitPermissions);
    if (role in ROLE_DEFAULT_PERMISSIONS) {
      for (const p of ROLE_DEFAULT_PERMISSIONS[role as keyof typeof ROLE_DEFAULT_PERMISSIONS]) {
        set.add(p);
      }
    } else {
      const custom = Array.from(this.database.db.customRoles.values()).find(
        (r) => r.storeId === storeId && r.name === role,
      );
      if (custom) {
        for (const p of custom.permissions) {
          set.add(p);
        }
      }
    }
    return Array.from(set);
  }
}

/**
 * Platform Admin Console Guard enforcing SSO/Token + 2FA + optional IP Allowlist + Admin RBAC (FR-ADM-010).
 */
@Injectable()
export class PlatformAdminGuard implements CanActivate {
  private readonly validAdminTokens = new Map<string, { id: string; email: string; role: AdminRole }>([
    ['matjary-super-admin-token', { id: 'admin-001', email: 'superadmin@matjary.com', role: 'super_admin' }],
    ['matjary-support-admin-token', { id: 'admin-002', email: 'support@matjary.com', role: 'support' }],
    ['matjary-finance-admin-token', { id: 'admin-003', email: 'finance@matjary.com', role: 'finance' }],
    ['matjary-compliance-admin-token', { id: 'admin-004', email: 'compliance@matjary.com', role: 'compliance' }],
  ]);

  constructor(
    private readonly database: DatabaseService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<ApiRequest>();
    const adminToken = getHeader(req, 'x-admin-token');
    const twoFactorCode = getHeader(req, 'x-admin-2fa-code');
    const clientIp = getHeader(req, 'x-forwarded-for')?.split(',')[0]?.trim() || req.ip || '127.0.0.1';

    if (!adminToken || !this.validAdminTokens.has(adminToken)) {
      throw new UnauthorizedException('Valid platform admin token required');
    }

    // Enforce mandatory 2FA verification (FR-ADM-010)
    if (!twoFactorCode || twoFactorCode !== this.database.globalConfig.adminTwoFactorSecretCode) {
      throw new UnauthorizedException('Platform Admin 2FA verification required (invalid or missing x-admin-2fa-code)');
    }

    // Enforce optional IP allowlist (FR-ADM-010)
    const allowlist = this.database.globalConfig.adminIpAllowlist;
    if (allowlist.length > 0 && !allowlist.includes(clientIp)) {
      throw new ForbiddenException(`Admin access denied from IP ${clientIp}`);
    }

    const adminInfo = this.validAdminTokens.get(adminToken)!;
    const allowedRoles =
      this.reflector.getAllAndOverride<AdminRole[]>(ADMIN_ROLES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (allowedRoles.length > 0 && adminInfo.role !== 'super_admin' && !allowedRoles.includes(adminInfo.role)) {
      throw new ForbiddenException(`Admin role '${adminInfo.role}' lacks access to this operation`);
    }

    req.admin = {
      ...adminInfo,
      twoFactorVerified: true,
    };
    return true;
  }
}
