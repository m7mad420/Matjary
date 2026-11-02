import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OwnerOrAdminOnly, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { StaffService } from './staff.service.js';

@ApiTags('Staff & RBAC')
@ApiBearerAuth()
@Controller('staff')
@UseGuards(AuthGuard, RbacGuard)
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  @RequirePermissions('staff:view')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'List store staff members' })
  listStaff(@Req() req: ApiRequest) {
    return this.staff.listStaff(req.storeId!);
  }

  @Get('roles')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'List predefined and custom RBAC roles' })
  listRoles(@Req() req: ApiRequest) {
    return this.staff.listRoles(req.storeId!);
  }

  @Post('roles')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Create a custom granular RBAC role' })
  createCustomRole(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.staff.createCustomRole(req.storeId!, req.user!.id, body);
  }

  @Post('invite')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Invite staff member (plan-limit enforced)' })
  inviteStaff(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.staff.inviteStaff(req.storeId!, req.user!.id, body);
  }

  @Post(':memberId/accept')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Activate invited staff member' })
  acceptInvite(
    @Req() req: ApiRequest,
    @Param('memberId') memberId: string,
    @Body() body: { password?: string },
  ) {
    return this.staff.acceptInvitation(req.storeId!, memberId, body?.password);
  }

  @Put(':memberId/role')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Update staff member role and permissions' })
  updateRole(
    @Req() req: ApiRequest,
    @Param('memberId') memberId: string,
    @Body() body: { role: string; permissions?: string[] },
  ) {
    return this.staff.updateStaffRole(req.storeId!, req.user!.id, memberId, body.role, body.permissions);
  }

  @Delete(':memberId')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Deactivate staff member immediately and revoke active sessions' })
  deactivate(@Req() req: ApiRequest, @Param('memberId') memberId: string) {
    return this.staff.deactivateStaff(req.storeId!, req.user!.id, memberId);
  }

  @Get('audit-logs')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Query immutable store activity & audit log' })
  getAuditLogs(
    @Req() req: ApiRequest,
    @Query('actorId') actorId?: string,
    @Query('entity') entity?: string,
    @Query('action') action?: string,
  ) {
    return this.staff.queryAuditLogs(req.storeId!, { actorId, entity, action });
  }
}
