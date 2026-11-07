import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { PlanDefinition } from '@matjary/schemas';
import type { DbModerationFlag, DbSubscriptionInvoice } from '@matjary/database';
import { AdminRoles } from '../core/auth.decorators.js';
import type { PlatformGlobalConfig } from '../core/database.service.js';
import { PlatformAdminGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { AdminService } from './admin.service.js';

@ApiTags('Platform Admin Console')
@Controller('admin')
@UseGuards(PlatformAdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('session')
  @AdminRoles('super_admin', 'support', 'finance', 'compliance')
  @ApiOperation({ summary: 'Verify Platform Admin operator token + 2FA session & return active RBAC role' })
  getSession(@Req() req: ApiRequest) {
    return {
      authenticated: true,
      admin: req.admin,
      serverTime: new Date().toISOString(),
    };
  }

  @Get('audit-logs')
  @AdminRoles('super_admin', 'support', 'finance', 'compliance')
  @ApiOperation({ summary: 'List immutable platform audit logs (FR-ADM-011)' })
  listAuditLogs(@Query('limit') limit?: string) {
    return this.admin.listAuditLogs(limit ? Number(limit) : 100);
  }

  @Get('tenants')
  @AdminRoles('super_admin', 'support', 'finance', 'compliance')
  @ApiOperation({ summary: 'List all platform stores/tenants with search & GMV/plan/status filters' })
  listTenants(
    @Query('search') search?: string,
    @Query('planCode') planCode?: string,
    @Query('status') status?: string,
    @Query('category') category?: string,
    @Query('minGmvPiasters') minGmv?: string,
  ) {
    return this.admin.listTenants({
      search,
      planCode,
      status,
      category,
      minGmvPiasters: minGmv ? Number(minGmv) : undefined,
    });
  }

  @Post('tenants/:storeId/suspend')
  @AdminRoles('super_admin', 'compliance')
  @ApiOperation({ summary: 'Suspend tenant store with mandatory audited reason' })
  suspend(@Req() req: ApiRequest, @Param('storeId') storeId: string, @Body() body: { reason: string }) {
    return this.admin.suspendStore(req.admin!.id, storeId, body?.reason ?? '');
  }

  @Post('tenants/:storeId/reactivate')
  @AdminRoles('super_admin', 'support', 'compliance')
  @ApiOperation({ summary: 'Reactivate tenant store with mandatory audited reason' })
  reactivate(@Req() req: ApiRequest, @Param('storeId') storeId: string, @Body() body: { reason: string }) {
    return this.admin.reactivateStore(req.admin!.id, storeId, body?.reason ?? '');
  }

  @Post('tenants/:storeId/extend-trial')
  @AdminRoles('super_admin', 'support')
  @ApiOperation({ summary: 'Extend store free trial with mandatory audited reason' })
  extendTrial(
    @Req() req: ApiRequest,
    @Param('storeId') storeId: string,
    @Body() body: { extraDays: number; reason: string },
  ) {
    return this.admin.extendTrial(req.admin!.id, storeId, body.extraDays, body?.reason ?? '');
  }

  @Post('tenants/:storeId/change-plan')
  @AdminRoles('super_admin', 'finance')
  @ApiOperation({ summary: 'Change store subscription plan with mandatory audited reason' })
  changePlan(
    @Req() req: ApiRequest,
    @Param('storeId') storeId: string,
    @Body() body: { planCode: PlanDefinition['code']; reason: string },
  ) {
    return this.admin.changeStorePlan(req.admin!.id, storeId, body.planCode, body?.reason ?? '');
  }

  @Post('tenants/:storeId/credits')
  @AdminRoles('super_admin', 'finance', 'support')
  @ApiOperation({ summary: 'Apply subscription credits to store with mandatory audited reason' })
  applyCredits(
    @Req() req: ApiRequest,
    @Param('storeId') storeId: string,
    @Body() body: { creditsPiasters: number; reason: string },
  ) {
    return this.admin.applyStoreCredits(req.admin!.id, storeId, body.creditsPiasters, body?.reason ?? '');
  }

  @Put('plans')
  @AdminRoles('super_admin')
  @ApiOperation({ summary: 'Create or update subscription plan limits & pricing dynamically' })
  upsertPlan(@Req() req: ApiRequest, @Body() body: { plan: PlanDefinition; reason: string }) {
    return this.admin.upsertPlanConfig(req.admin!.id, body.plan, body?.reason ?? '');
  }

  @Get('metrics')
  @AdminRoles('super_admin', 'finance', 'support')
  @ApiOperation({ summary: 'Platform-wide MRR, GMV, active stores, trials, churn, and WhatsApp metrics' })
  getMetrics() {
    return this.admin.getPlatformMetrics();
  }

  @Post('moderation/flags')
  @AdminRoles('super_admin', 'compliance', 'support')
  @ApiOperation({ summary: 'Flag store or product for Acceptable-Use Policy moderation review' })
  flagContent(@Body() body: { storeId: string; productId?: string; reason: string }) {
    return this.admin.createModerationFlag(body);
  }

  @Get('moderation/flags')
  @AdminRoles('super_admin', 'compliance')
  @ApiOperation({ summary: 'List content moderation flags' })
  listFlags(@Query('status') status?: DbModerationFlag['status']) {
    return this.admin.listModerationFlags(status);
  }

  @Post('moderation/flags/:flagId/resolve')
  @AdminRoles('super_admin', 'compliance')
  @ApiOperation({ summary: 'Approve or take down flagged content with mandatory audited reason' })
  resolveFlag(
    @Req() req: ApiRequest,
    @Param('flagId') flagId: string,
    @Body() body: { action: 'approve' | 'take_down'; reason: string },
  ) {
    return this.admin.resolveModerationFlag(req.admin!.id, flagId, body);
  }

  @Get('config')
  @AdminRoles('super_admin')
  @ApiOperation({ summary: 'Get global platform configuration' })
  getConfig() {
    return this.admin.getGlobalConfig();
  }

  @Put('config')
  @AdminRoles('super_admin')
  @ApiOperation({ summary: 'Update global platform configuration with mandatory audited reason' })
  updateConfig(
    @Req() req: ApiRequest,
    @Body() body: { patch: Partial<PlatformGlobalConfig>; reason: string },
  ) {
    return this.admin.updateGlobalConfig(req.admin!.id, body.patch, body?.reason ?? '');
  }

  @Get('invoices')
  @AdminRoles('super_admin', 'finance')
  @ApiOperation({ summary: 'List platform subscription payment invoices' })
  listInvoices(@Query('status') status?: DbSubscriptionInvoice['status']) {
    return this.admin.listSubscriptionInvoices(status);
  }

  @Post('invoices/:invoiceId/refund')
  @AdminRoles('super_admin', 'finance')
  @ApiOperation({ summary: 'Refund subscription invoice with mandatory audited reason' })
  refundInvoice(
    @Req() req: ApiRequest,
    @Param('invoiceId') invoiceId: string,
    @Body() body: { reason: string },
  ) {
    return this.admin.refundSubscriptionInvoice(req.admin!.id, invoiceId, body?.reason ?? '');
  }

  @Post('impersonation/start')
  @AdminRoles('super_admin', 'support')
  @ApiOperation({ summary: 'Create time-boxed read-only support impersonation session (FR-ADM-005)' })
  startImpersonation(
    @Req() req: ApiRequest,
    @Body() body: { storeId: string; reason: string; durationMinutes?: number },
  ) {
    return this.admin.createImpersonationSession(req.admin!.id, req.admin?.email ?? 'admin@matjary.com', body);
  }

  @Get('impersonation/:sessionId')
  @ApiOperation({ summary: 'Verify and retrieve impersonation session' })
  getImpersonation(@Param('sessionId') sessionId: string) {
    return this.admin.getImpersonationSession(sessionId);
  }

  @Post('impersonation/:sessionId/revoke')
  @AdminRoles('super_admin', 'support')
  @ApiOperation({ summary: 'Revoke active support impersonation session' })
  revokeImpersonation(@Req() req: ApiRequest, @Param('sessionId') sessionId: string) {
    return this.admin.revokeImpersonationSession(req.admin!.id, sessionId);
  }

  @Post('tickets')
  @ApiOperation({ summary: 'Create merchant support ticket (FR-ADM-008)' })
  createTicket(@Req() req: ApiRequest, @Body() body: any) {
    return this.admin.createSupportTicket(req.storeId!, req.user?.id || 'anonymous', req.user?.phone || '01000000000', body);
  }

  @Get('tickets')
  @AdminRoles('super_admin', 'support')
  @ApiOperation({ summary: 'List support tickets with merchant store & subscription context (FR-ADM-008)' })
  listTickets(@Query('status') status?: string) {
    return this.admin.listSupportTickets(status);
  }

  @Put('tickets/:ticketId/status')
  @AdminRoles('super_admin', 'support')
  @ApiOperation({ summary: 'Update support ticket status' })
  updateTicketStatus(
    @Req() req: ApiRequest,
    @Param('ticketId') ticketId: string,
    @Body() body: { status: any },
  ) {
    return this.admin.updateSupportTicket(req.admin!.id, ticketId, body?.status);
  }

  @Post('announcements')
  @AdminRoles('super_admin', 'support')
  @ApiOperation({ summary: 'Create platform-wide merchant announcement (FR-ADM-009)' })
  createAnnouncement(@Req() req: ApiRequest, @Body() body: any) {
    return this.admin.createPlatformAnnouncement(req.admin!.id, body);
  }

  @Get('announcements')
  @ApiOperation({ summary: 'List platform-wide merchant announcements (FR-ADM-009)' })
  listAnnouncements(@Query('activeOnly') activeOnly?: string) {
    return this.admin.listPlatformAnnouncements(activeOnly !== 'false');
  }
}
