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
exports.StaffService = void 0;
const common_1 = require("@nestjs/common");
const node_crypto_1 = require("node:crypto");
const schemas_1 = require("@matjary/schemas");
const eg_geo_1 = require("@matjary/eg-geo");
const database_service_js_1 = require("../core/database.service.js");
const entitlements_service_js_1 = require("../core/entitlements.service.js");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const types_js_1 = require("../core/types.js");
let StaffService = class StaffService {
    database;
    entitlements;
    constructor(database, entitlements) {
        this.database = database;
        this.entitlements = entitlements;
    }
    listRoles(storeId) {
        this.database.getStoreOrThrow(storeId);
        const predefined = schemas_1.PredefinedRoles.map((role) => ({
            name: role,
            type: 'predefined',
            permissions: auth_decorators_js_1.ROLE_DEFAULT_PERMISSIONS[role],
        }));
        const custom = this.database.db
            .filterByTenant(storeId, this.database.db.customRoles.values())
            .map((r) => ({
            id: r.id,
            name: r.name,
            type: 'custom',
            permissions: r.permissions,
        }));
        return { predefined, custom };
    }
    createCustomRole(storeId, actorId, rawInput) {
        this.database.getStoreOrThrow(storeId);
        const input = (0, types_js_1.validateWithZod)(schemas_1.CreateCustomRoleSchema, rawInput);
        const roleName = input.name.trim();
        if (schemas_1.PredefinedRoles.includes(roleName)) {
            throw new common_1.ConflictException(`'${roleName}' is a reserved predefined role name`);
        }
        const exists = this.database.db
            .filterByTenant(storeId, this.database.db.customRoles.values())
            .some((r) => r.name.toLowerCase() === roleName.toLowerCase());
        if (exists) {
            throw new common_1.ConflictException(`Custom role '${roleName}' already exists in this store`);
        }
        const customRole = {
            id: (0, node_crypto_1.randomUUID)(),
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
    async inviteStaff(storeId, actorId, rawInput, options) {
        this.database.getStoreOrThrow(storeId);
        this.entitlements.assertMaxStaff(storeId, 1);
        const input = (0, types_js_1.validateWithZod)(schemas_1.InviteStaffSchema, rawInput);
        if (!input.email && !input.phone) {
            throw new common_1.BadRequestException('Either email or Egyptian mobile number is required to invite staff');
        }
        if (input.role === 'owner') {
            throw new common_1.ForbiddenException('Cannot invite another owner via staff invitation');
        }
        const resolvedPerms = this.resolveRolePermissions(storeId, input.role, input.permissions);
        const normalizedPhone = input.phone ? (0, eg_geo_1.normalizeEgyptianPhone)(input.phone) ?? undefined : undefined;
        const lowerEmail = input.email?.trim().toLowerCase();
        let user = this.findExistingUser(lowerEmail, normalizedPhone);
        if (!user) {
            user = {
                id: (0, node_crypto_1.randomUUID)(),
                name: input.name.trim(),
                phone: normalizedPhone ?? `+2010${Math.floor(10000000 + Math.random() * 89999999)}`,
                email: lowerEmail,
                passwordHash: (0, types_js_1.hashPassword)(options?.initialPassword ?? (0, node_crypto_1.randomBytes)(16).toString('hex')),
                isPhoneVerified: Boolean(normalizedPhone),
                isEmailVerified: Boolean(lowerEmail),
                createdAt: new Date().toISOString(),
            };
            this.database.db.users.set(user.id, user);
        }
        else if (options?.initialPassword) {
            user.passwordHash = (0, types_js_1.hashPassword)(options.initialPassword);
        }
        const existingMember = this.database.db
            .filterByTenant(storeId, this.database.db.members.values())
            .find((m) => m.userId === user.id && m.status !== 'deactivated');
        if (existingMember) {
            throw new common_1.ConflictException('User is already an active or invited staff member of this store');
        }
        const member = {
            id: (0, node_crypto_1.randomUUID)(),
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
        }
        else if (normalizedPhone) {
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
    acceptInvitation(storeId, memberId, password) {
        const member = this.database.db.assertTenant(storeId, this.database.db.members.get(memberId));
        if (member.status === 'deactivated') {
            throw new common_1.ForbiddenException('Invitation has been deactivated');
        }
        member.status = 'active';
        const user = this.database.db.users.get(member.userId);
        if (user && password) {
            user.passwordHash = (0, types_js_1.hashPassword)(password);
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
    updateStaffRole(storeId, actorId, memberId, newRole, explicitPermissions = []) {
        const member = this.database.db.assertTenant(storeId, this.database.db.members.get(memberId));
        if (member.role === 'owner') {
            throw new common_1.ForbiddenException('Cannot modify the primary store owner role');
        }
        if (newRole === 'owner') {
            throw new common_1.ForbiddenException('Use store ownership transfer instead of role update');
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
    deactivateStaff(storeId, actorId, memberId) {
        const member = this.database.db.assertTenant(storeId, this.database.db.members.get(memberId));
        if (member.role === 'owner') {
            throw new common_1.ForbiddenException('Store owner cannot be deactivated');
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
    listStaff(storeId) {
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
    queryAuditLogs(storeId, filters) {
        this.database.getStoreOrThrow(storeId);
        const logs = this.database.db.auditLogs
            .filter((log) => {
            if (log.storeId !== storeId)
                return false;
            if (filters?.actorId && log.actorId !== filters.actorId)
                return false;
            if (filters?.entity && log.entity !== filters.entity)
                return false;
            if (filters?.action && !log.action.includes(filters.action))
                return false;
            return true;
        })
            .map((log) => structuredClone(log))
            .reverse();
        return filters?.limit ? logs.slice(0, filters.limit) : logs;
    }
    resolveRolePermissions(storeId, role, extraPermissions) {
        if (schemas_1.PredefinedRoles.includes(role)) {
            const defaults = auth_decorators_js_1.ROLE_DEFAULT_PERMISSIONS[role];
            return Array.from(new Set([...defaults, ...extraPermissions]));
        }
        const customRole = this.database.db
            .filterByTenant(storeId, this.database.db.customRoles.values())
            .find((r) => r.name === role);
        if (!customRole) {
            throw new common_1.NotFoundException(`Role '${role}' does not exist in this store`);
        }
        return Array.from(new Set([...customRole.permissions, ...extraPermissions]));
    }
    findExistingUser(email, phone) {
        for (const user of this.database.db.users.values()) {
            if (email && user.email?.toLowerCase() === email)
                return user;
            if (phone && user.phone === phone)
                return user;
        }
        return undefined;
    }
};
exports.StaffService = StaffService;
exports.StaffService = StaffService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_js_1.DatabaseService,
        entitlements_service_js_1.EntitlementsService])
], StaffService);
//# sourceMappingURL=staff.service.js.map