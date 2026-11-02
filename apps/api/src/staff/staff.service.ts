import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import {
  CreateCustomRoleSchema,
  InviteStaffSchema,
  PredefinedRoles,
  type PredefinedRole,
} from '@matjary/schemas';
import { normalizeEgyptianPhone } from '@matjary/eg-geo';
import type { DbCustomRole, DbStoreMember, DbUser } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { ROLE_DEFAULT_PERMISSIONS } from '../core/auth.decorators.js';
import { hashPassword, validateWithZod } from '../core/types.js';

@Injectable()
export class StaffService {
  constructor(
    private readonly database: DatabaseService,
    private readonly entitlements: EntitlementsService,
  ) {}

  listRoles(storeId: string) {
    this.database.getStoreOrThrow(storeId);
    const predefined = PredefinedRoles.map((role) => ({
      name: role,
      type: 'predefined' as const,
      permissions: ROLE_DEFAULT_PERMISSIONS[role],
    }));
    const custom = this.database.db
      .filterByTenant(storeId, this.database.db.customRoles.values())
      .map((r) => ({
        id: r.id,
        name: r.name,
        type: 'custom' as const,
        permissions: r.permissions,
      }));
    return { predefined, custom };
  }

  createCustomRole(storeId: string, actorId: string, rawInput: unknown): DbCustomRole {
    this.database.getStoreOrThrow(storeId);
    const input = validateWithZod(CreateCustomRoleSchema, rawInput);
    const roleName = input.name.trim();

    if ((PredefinedRoles as readonly string[]).includes(roleName)) {
      throw new ConflictException(`'${roleName}' is a reserved predefined role name`);
    }

    const exists = this.database.db
      .filterByTenant(storeId, this.database.db.customRoles.values())
      .some((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (exists) {
      throw new ConflictException(`Custom role '${roleName}' already exists in this store`);
    }

    const customRole: DbCustomRole = {
      id: randomUUID(),
      storeId,
      name: roleName,
      permissions: Array.from(new Set(input.permissions)),
      createdAt: new Date().toISOString(),
    };
    this.database.db.customRoles.set(customRole.id, customRole);

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'staff.custom_role.created',
      entity: 'custom_role',
      entityId: customRole.id,
      after: customRole,
    });

    return customRole;
  }

  /**
   * Invites a staff member subject to plan limits (FR-ACC-001, FR-ACC-002).
   */
  async inviteStaff(
    storeId: string,
    actorId: string,
    rawInput: unknown,
    options?: { autoActivate?: boolean; initialPassword?: string },
  ) {
    this.database.getStoreOrThrow(storeId);
    this.entitlements.assertMaxStaff(storeId, 1);

    const input = validateWithZod(InviteStaffSchema, rawInput);
    if (!input.email && !input.phone) {
      throw new BadRequestException('Either email or Egyptian mobile number is required to invite staff');
    }
    if (input.role === 'owner') {
      throw new ForbiddenException('Cannot invite another owner via staff invitation');
    }

    const resolvedPerms = this.resolveRolePermissions(storeId, input.role, input.permissions);
    const normalizedPhone = input.phone ? normalizeEgyptianPhone(input.phone) ?? undefined : undefined;
    const lowerEmail = input.email?.trim().toLowerCase();

    let user = this.findExistingUser(lowerEmail, normalizedPhone);
    if (!user) {
      user = {
        id: randomUUID(),
        name: input.name.trim(),
        phone: normalizedPhone ?? `+2010${Math.floor(10000000 + Math.random() * 89999999)}`,
        email: lowerEmail,
        passwordHash: hashPassword(options?.initialPassword ?? randomBytes(16).toString('hex')),
        isPhoneVerified: Boolean(normalizedPhone),
        isEmailVerified: Boolean(lowerEmail),
        createdAt: new Date().toISOString(),
      };
      this.database.db.users.set(user.id, user);
    } else if (options?.initialPassword) {
      user.passwordHash = hashPassword(options.initialPassword);
    }

    const existingMember = this.database.db
      .filterByTenant(storeId, this.database.db.members.values())
      .find((m) => m.userId === user!.id && m.status !== 'deactivated');
    if (existingMember) {
      throw new ConflictException('User is already an active or invited staff member of this store');
    }

    const member: DbStoreMember = {
      id: randomUUID(),
      storeId,
      userId: user.id,
      role: input.role,
      permissions: resolvedPerms,
      status: options?.autoActivate ? 'active' : 'invited',
      createdAt: new Date().toISOString(),
    };
    this.database.db.members.set(member.id, member);

    if (lowerEmail) {
      await this.database.adapters.email.sendTransactionalEmail({
        to: lowerEmail,
        subject: 'دعوة للانضمام لفريق المتجر على متجري | Staff Invitation',
        bodyHtml: `<p>تمت دعوتك للانضمام بدور ${member.role}. رقم الدعوة: ${member.id}</p>`,
        locale: 'ar',
      });
    } else if (normalizedPhone) {
      await this.database.adapters.sms.sendMessage({
        storeId,
        recipientPhone: normalizedPhone,
        messageText: `تمت دعوتك للانضمام لفريق العمل على متجري بدور ${member.role}`,
      });
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'staff.invited',
      entity: 'store_member',
      entityId: member.id,
      after: { userId: user.id, role: member.role, permissions: member.permissions, status: member.status },
    });

    return {
      member,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
    };
  }

  acceptInvitation(storeId: string, memberId: string, password?: string) {
    const member = this.database.db.assertTenant(storeId, this.database.db.members.get(memberId));
    if (member.status === 'deactivated') {
      throw new ForbiddenException('Invitation has been deactivated');
    }

    member.status = 'active';
    const user = this.database.db.users.get(member.userId);
    if (user && password) {
      user.passwordHash = hashPassword(password);
    }

    this.database.recordAudit({
      storeId,
      actorType: 'staff',
      actorId: member.userId,
      action: 'staff.invitation_accepted',
      entity: 'store_member',
      entityId: member.id,
    });

    return member;
  }

  updateStaffRole(
    storeId: string,
    actorId: string,
    memberId: string,
    newRole: string,
    explicitPermissions: string[] = [],
  ) {
    const member = this.database.db.assertTenant(storeId, this.database.db.members.get(memberId));
    if (member.role === 'owner') {
      throw new ForbiddenException('Cannot modify the primary store owner role');
    }
    if (newRole === 'owner') {
      throw new ForbiddenException('Use store ownership transfer instead of role update');
    }

    const before = { role: member.role, permissions: [...member.permissions] };
    member.role = newRole;
    member.permissions = this.resolveRolePermissions(storeId, newRole, explicitPermissions);

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'staff.role_updated',
      entity: 'store_member',
      entityId: member.id,
      before,
      after: { role: member.role, permissions: member.permissions },
    });

    return member;
  }

  /**
   * Instant staff deactivation terminating all active sessions immediately (FR-ACC-005).
   */
  deactivateStaff(storeId: string, actorId: string, memberId: string) {
    const member = this.database.db.assertTenant(storeId, this.database.db.members.get(memberId));
    if (member.role === 'owner') {
      throw new ForbiddenException('Store owner cannot be deactivated');
    }

    const beforeStatus = member.status;
    member.status = 'deactivated';

    let revokedSessionsCount = 0;
    for (const session of this.database.db.sessions.values()) {
      if (session.userId === member.userId && (!session.storeId || session.storeId === storeId) && !session.revoked) {
        session.revoked = true;
        revokedSessionsCount += 1;
      }
    }

    this.database.recordAudit({
      storeId,
      actorType: 'merchant',
      actorId,
      action: 'staff.deactivated',
      entity: 'store_member',
      entityId: member.id,
      before: { status: beforeStatus },
      after: { status: 'deactivated', revokedSessionsCount },
    });

    return {
      memberId: member.id,
      status: member.status,
      revokedSessionsCount,
    };
  }

  listStaff(storeId: string) {
    return this.database.db
      .filterByTenant(storeId, this.database.db.members.values())
      .map((member) => {
        const user = this.database.db.users.get(member.userId);
        return {
          ...member,
          user: user
            ? { id: user.id, name: user.name, email: user.email, phone: user.phone }
            : undefined,
        };
      });
  }

  /**
   * Immutable activity / audit log queryable by Owner/Admin (FR-ACC-004).
   */
  queryAuditLogs(
    storeId: string,
    filters?: { actorId?: string; entity?: string; action?: string; limit?: number },
  ) {
    this.database.getStoreOrThrow(storeId);
    const logs = this.database.db.auditLogs
      .filter((log) => {
        if (log.storeId !== storeId) return false;
        if (filters?.actorId && log.actorId !== filters.actorId) return false;
        if (filters?.entity && log.entity !== filters.entity) return false;
        if (filters?.action && !log.action.includes(filters.action)) return false;
        return true;
      })
      .map((log) => structuredClone(log))
      .reverse();

    return filters?.limit ? logs.slice(0, filters.limit) : logs;
  }

  private resolveRolePermissions(storeId: string, role: string, extraPermissions: string[]): string[] {
    if ((PredefinedRoles as readonly string[]).includes(role)) {
      const defaults = ROLE_DEFAULT_PERMISSIONS[role as PredefinedRole];
      return Array.from(new Set([...defaults, ...extraPermissions]));
    }
    const customRole = this.database.db
      .filterByTenant(storeId, this.database.db.customRoles.values())
      .find((r) => r.name === role);
    if (!customRole) {
      throw new NotFoundException(`Role '${role}' does not exist in this store`);
    }
    return Array.from(new Set([...customRole.permissions, ...extraPermissions]));
  }

  private findExistingUser(email?: string, phone?: string): DbUser | undefined {
    for (const user of this.database.db.users.values()) {
      if (email && user.email?.toLowerCase() === email) return user;
      if (phone && user.phone === phone) return user;
    }
    return undefined;
  }
}
