import { Body, Controller, Get, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import { getHeader, type ApiRequest } from '../core/types.js';
import { WhatsappService } from './whatsapp.service.js';

@ApiTags('WhatsApp Cloud API & COD Automation')
@Controller('whatsapp')
@UseGuards(AuthGuard, RbacGuard)
export class WhatsappController {
  constructor(private readonly whatsapp: WhatsappService) {}

  @ApiBearerAuth()
  @Post('connect')
  @RequirePermissions('whatsapp:edit')
  @ApiOperation({ summary: 'Connect WABA via Meta Embedded Signup & provision AR/EN template library' })
  connect(
    @Req() req: ApiRequest,
    @Body()
    body: {
      wabaId: string;
      phoneNumberId: string;
      displayPhone: string;
      displayName: string;
      accessToken: string;
      codTimeoutMinutes?: number;
    },
  ) {
    return this.whatsapp.connectEmbeddedSignup(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('connection')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'Get WABA connection status and quota usage' })
  getConnection(@Req() req: ApiRequest) {
    return {
      connection: this.whatsapp.getConnection(req.storeId!) ?? null,
      quota: this.whatsapp.getQuotaUsage(req.storeId!),
    };
  }

  @ApiBearerAuth()
  @Put('settings')
  @RequirePermissions('whatsapp:edit')
  @ApiOperation({ summary: 'Update per-event notification toggles & COD confirmation timeout' })
  updateSettings(
    @Req() req: ApiRequest,
    @Body() body: { eventToggles?: Record<string, boolean>; codTimeoutMinutes?: number },
  ) {
    return this.whatsapp.updateEventToggles(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('templates')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'List Meta-compliant AR/EN WhatsApp templates and approval status' })
  listTemplates(@Req() req: ApiRequest) {
    return this.whatsapp.listTemplates(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('templates')
  @RequirePermissions('whatsapp:create')
  @ApiOperation({ summary: 'Submit custom utility or marketing WhatsApp template for Meta approval' })
  submitTemplate(
    @Req() req: ApiRequest,
    @Body()
    body: {
      name: string;
      category: 'UTILITY' | 'MARKETING';
      language: 'ar' | 'en';
      bodyText: string;
      buttons?: string[];
    },
  ) {
    return this.whatsapp.submitCustomTemplate(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Post('marketing/send')
  @RequirePermissions('whatsapp:create')
  @ApiOperation({ summary: 'Send marketing WhatsApp message (enforcing PDPL opt-in & STOP/إيقاف opt-out)' })
  sendMarketing(
    @Req() req: ApiRequest,
    @Body() body: { customerPhone: string; templateName: string; bodyText?: string },
  ) {
    return this.whatsapp.sendMarketingMessage(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('messages')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'List store WhatsApp message log & delivery statuses' })
  listMessages(@Req() req: ApiRequest, @Query('orderId') orderId?: string) {
    return this.whatsapp.listMessages(req.storeId!, orderId);
  }

  @ApiBearerAuth()
  @Get('quota')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'Get monthly WhatsApp message metering & overage cost' })
  getQuota(@Req() req: ApiRequest) {
    return this.whatsapp.getQuotaUsage(req.storeId!);
  }

  @Public()
  @Post('webhooks/meta')
  @ApiOperation({ summary: 'Ingest X-Hub-Signature-256 verified Meta WhatsApp webhook' })
  ingestWebhook(@Req() req: ApiRequest, @Body() body: unknown) {
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    const sig = getHeader(req, 'x-hub-signature-256') ?? '';
    return this.whatsapp.handleMetaWebhook(raw, sig);
  }

  @ApiBearerAuth()
  @Post('cod/sweep-timeouts')
  @RequirePermissions('whatsapp:edit')
  @ApiOperation({ summary: 'Flag unanswered COD WhatsApp confirmation orders past timeout' })
  sweepTimeouts(@Req() req: ApiRequest) {
    return this.whatsapp.sweepUnconfirmedCodOrders(Date.now(), req.storeId!);
  }
}
