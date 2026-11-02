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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaffController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_decorators_js_1 = require("../core/auth.decorators.js");
const guards_js_1 = require("../core/guards.js");
const staff_service_js_1 = require("./staff.service.js");
let StaffController = class StaffController {
    staff;
    constructor(staff) {
        this.staff = staff;
    }
    listStaff(req) {
        return this.staff.listStaff(req.storeId);
    }
    listRoles(req) {
        return this.staff.listRoles(req.storeId);
    }
    createCustomRole(req, body) {
        return this.staff.createCustomRole(req.storeId, req.user.id, body);
    }
    inviteStaff(req, body) {
        return this.staff.inviteStaff(req.storeId, req.user.id, body);
    }
    acceptInvite(req, memberId, body) {
        return this.staff.acceptInvitation(req.storeId, memberId, body?.password);
    }
    updateRole(req, memberId, body) {
        return this.staff.updateStaffRole(req.storeId, req.user.id, memberId, body.role, body.permissions);
    }
    deactivate(req, memberId) {
        return this.staff.deactivateStaff(req.storeId, req.user.id, memberId);
    }
    getAuditLogs(req, actorId, entity, action) {
        return this.staff.queryAuditLogs(req.storeId, { actorId, entity, action });
    }
};
exports.StaffController = StaffController;
__decorate([
    (0, common_1.Get)(),
    (0, auth_decorators_js_1.RequirePermissions)('staff:view'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'List store staff members' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "listStaff", null);
__decorate([
    (0, common_1.Get)('roles'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'List predefined and custom RBAC roles' }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "listRoles", null);
__decorate([
    (0, common_1.Post)('roles'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a custom granular RBAC role' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "createCustomRole", null);
__decorate([
    (0, common_1.Post)('invite'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Invite staff member (plan-limit enforced)' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "inviteStaff", null);
__decorate([
    (0, common_1.Post)(':memberId/accept'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Activate invited staff member' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('memberId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "acceptInvite", null);
__decorate([
    (0, common_1.Put)(':memberId/role'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update staff member role and permissions' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('memberId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "updateRole", null);
__decorate([
    (0, common_1.Delete)(':memberId'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Deactivate staff member immediately and revoke active sessions' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('memberId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "deactivate", null);
__decorate([
    (0, common_1.Get)('audit-logs'),
    (0, auth_decorators_js_1.OwnerOrAdminOnly)(),
    (0, swagger_1.ApiOperation)({ summary: 'Query immutable store activity & audit log' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Query)('actorId')),
    __param(2, (0, common_1.Query)('entity')),
    __param(3, (0, common_1.Query)('action')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String]),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "getAuditLogs", null);
exports.StaffController = StaffController = __decorate([
    (0, swagger_1.ApiTags)('Staff & RBAC'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('staff'),
    (0, common_1.UseGuards)(guards_js_1.AuthGuard, guards_js_1.RbacGuard),
    __metadata("design:paramtypes", [staff_service_js_1.StaffService])
], StaffController);
//# sourceMappingURL=staff.controller.js.map