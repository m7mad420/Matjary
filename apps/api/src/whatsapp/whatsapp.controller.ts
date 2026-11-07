import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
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
  @Get(['webhooks/meta', 'webhook'])
  @ApiOperation({ summary: 'Meta WhatsApp Cloud API hub.challenge webhook verification handshake' })
  verifyMetaWebhook(
    @Query('hub.mode') mode: string | undefined,
    @Query('hub.verify_token') verifyToken: string | undefined,
    @Query('hub.challenge') challenge: string | undefined,
    @Res() res: Response,
  ) {
    const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'matjary-wa-verify-token';
    if (mode === 'subscribe' && verifyToken === expectedToken && challenge) {
      res.status(200).type('text/plain').send(challenge);
      return;
    }
    throw new ForbiddenException('Invalid Meta WhatsApp webhook verification token');
  }

  @Public()
  @Post(['webhooks/meta', 'webhook'])
  @ApiOperation({ summary: 'Ingest X-Hub-Signature-256 verified Meta WhatsApp webhook' })
  ingestWebhook(@Req() req: ApiRequest & { rawBody?: Buffer }, @Body() body: unknown) {
    const raw =
      req.rawBody && req.rawBody.length > 0
        ? req.rawBody.toString('utf8')
        : typeof body === 'string'
          ? body
          : JSON.stringify(body);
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

  // ============================================================================
  // Phase 2 — Growth Release: Shared Team Inbox & Alerts (FR-WAP-009, 017)
  // ============================================================================

  @ApiBearerAuth()
  @Get('inbox/conversations')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'List customer WhatsApp conversations in Shared Team Inbox (FR-WAP-009)' })
  listConversations(
    @Req() req: ApiRequest,
    @Query('status') status?: 'open' | 'pending' | 'resolved',
    @Query('assignedStaffId') assignedStaffId?: string,
  ) {
    return this.whatsapp.listConversations(req.storeId!, { status, assignedStaffId });
  }

  @ApiBearerAuth()
  @Get('inbox/conversations/:id')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'Get WhatsApp conversation thread and customer order history (FR-WAP-009)' })
  getConversation(@Req() req: ApiRequest, @Query('id') id: string) {
    return this.whatsapp.getConversationDetails(req.storeId!, id);
  }

  @ApiBearerAuth()
  @Post('inbox/conversations/:id/reply')
  @RequirePermissions('whatsapp:create')
  @ApiOperation({ summary: 'Send staff reply to customer on WhatsApp from Shared Inbox (FR-WAP-009)' })
  replyConversation(
    @Req() req: ApiRequest,
    @Query('id') id: string,
    @Body() body: { text: string; mediaUrl?: string },
  ) {
    return this.whatsapp.sendTeamInboxReply(
      req.storeId!,
      id,
      body.text,
      req.user ? { id: req.user.id, name: req.user.name } : undefined,
      body.mediaUrl,
    );
  }

  @ApiBearerAuth()
  @Post('inbox/conversations/:id/assign')
  @RequirePermissions('whatsapp:edit')
  @ApiOperation({ summary: 'Assign conversation to a store staff member (FR-WAP-009)' })
  assignConversation(
    @Req() req: ApiRequest,
    @Query('id') id: string,
    @Body() body: { staffId: string; staffName: string },
  ) {
    return this.whatsapp.assignConversation(req.storeId!, id, body.staffId, body.staffName);
  }

  @ApiBearerAuth()
  @Post('inbox/conversations/:id/status')
  @RequirePermissions('whatsapp:edit')
  @ApiOperation({ summary: 'Update conversation status (open, pending, resolved)' })
  updateStatus(
    @Req() req: ApiRequest,
    @Query('id') id: string,
    @Body() body: { status: 'open' | 'pending' | 'resolved' },
  ) {
    return this.whatsapp.updateConversationStatus(req.storeId!, id, body.status);
  }

  @ApiBearerAuth()
  @Get('quick-replies')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'Get store WhatsApp quick-reply templates' })
  getQuickReplies(@Req() req: ApiRequest) {
    return this.whatsapp.getQuickReplies(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('alerts/test')
  @RequirePermissions('whatsapp:create')
  @ApiOperation({ summary: 'Send test merchant notification alert to own WhatsApp (FR-WAP-017)' })
  testAlert(
    @Req() req: ApiRequest,
    @Body() body: { alertType: 'new_order' | 'low_stock' | 'cancellation'; orderNumber?: number; totalEgp?: number },
  ) {
    return this.whatsapp.notifyMerchantAlert(req.storeId!, body.alertType, body);
  }

  @ApiBearerAuth()
  @Post('campaigns')
  @RequirePermissions('whatsapp:create')
  @ApiOperation({ summary: 'Create targeted WhatsApp broadcast campaign for customer segment (FR-WAP-011)' })
  createCampaign(
    @Req() req: ApiRequest,
    @Body()
    body: {
      name: string;
      segment: 'all' | 'new' | 'repeat' | 'vip' | 'inactive' | 'refused_delivery';
      templateName: string;
      templateLanguage?: string;
      variables?: Record<string, string>;
      scheduledAt?: string;
    },
  ) {
    return this.whatsapp.createBroadcastCampaign(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Post('campaigns/:id/execute')
  @RequirePermissions('whatsapp:create')
  @ApiOperation({ summary: 'Execute WhatsApp broadcast campaign immediately (FR-WAP-011)' })
  executeCampaign(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.whatsapp.executeBroadcastCampaign(req.storeId!, id);
  }

  @ApiBearerAuth()
  @Get('campaigns')
  @RequirePermissions('whatsapp:view')
  @ApiOperation({ summary: 'List WhatsApp broadcast campaigns with delivered, read & click metrics' })
  listCampaigns(@Req() req: ApiRequest) {
    return this.whatsapp.listBroadcastCampaigns(req.storeId!);
  }

  @Public()
  @Post('checkout-order')
  @ApiOperation({ summary: 'Place order via WhatsApp Checkout Mode and generate chat deep link (FR-WAP-003)' })
  async checkoutOrder(
    @Req() req: ApiRequest,
    @Body()
    body: {
      customerName: string;
      customerPhone: string;
      shippingAddress: {
        governorateId?: string;
        cityId?: string;
        streetAddress: string;
        building?: string;
        floor?: string;
        apartment?: string;
        landmark?: string;
      };
      items: Array<{ variantId: string; quantity: number }>;
      notes?: string;
    },
  ) {
    return await this.whatsapp.createWhatsAppCheckoutOrder(req.storeId!, body);
  }
}
