import { Body, Controller, Get, Param, Post, Put, Query, Req, Sse, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OwnerOrAdminOnly } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { NotificationsService } from './notifications.service.js';

@ApiTags('Notifications & Realtime')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(AuthGuard, RbacGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'List store in-app & multi-channel notifications' })
  list(@Req() req: ApiRequest, @Query('unreadOnly') unreadOnly?: string) {
    return this.notifications.listNotifications(req.storeId!, unreadOnly === 'true');
  }

  @Post(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  markRead(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.notifications.markAsRead(req.storeId!, id);
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Get merchant notification channel preferences' })
  getPreferences(@Req() req: ApiRequest) {
    return this.notifications.getMerchantPreferences(req.storeId!);
  }

  @Put('preferences')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Update merchant notification channel preferences' })
  updatePreferences(@Req() req: ApiRequest, @Body() body: Record<string, string[]>) {
    return this.notifications.updateMerchantPreferences(req.storeId!, req.user!.id, body);
  }

  @Get('web-push/vapid')
  @ApiOperation({ summary: 'Get VAPID public key for PWA Web Push' })
  getVapid() {
    return this.notifications.getVapidConfig();
  }

  @Post('web-push/subscribe')
  @ApiOperation({ summary: 'Register PWA Web Push subscription' })
  subscribeWebPush(
    @Req() req: ApiRequest,
    @Body() body: { endpoint: string; keys: { p256dh: string; auth: string } },
  ) {
    return this.notifications.registerWebPushSubscription(req.storeId!, req.user!.id, body);
  }

  @Sse('stream')
  @ApiOperation({ summary: 'Real-time SSE stream for new orders & dashboard alerts' })
  stream(@Req() req: ApiRequest) {
    return this.notifications.subscribeStoreEvents(req.storeId!);
  }

  // ============================================================================
  // Phase 2 — Growth Release: Customizable Content & Fallback (FR-NTF-003, FR-NTF-005)
  // ============================================================================

  @Get('templates')
  @ApiOperation({ summary: 'List custom notification templates (FR-NTF-003)' })
  listTemplates(@Req() req: ApiRequest) {
    return this.notifications.listCustomTemplates(req.storeId!);
  }

  @Post('templates')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Create or update customizable notification template (FR-NTF-003)' })
  saveTemplate(
    @Req() req: ApiRequest,
    @Body()
    body: {
      event: string;
      channel: 'email' | 'sms' | 'whatsapp';
      titleAr: string;
      bodyAr: string;
      titleEn?: string;
      bodyEn?: string;
    },
  ) {
    return this.notifications.setCustomTemplate(req.storeId!, body);
  }

  @Post('fallback/test')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Test WhatsApp with automatic SMS fallback upon failure (FR-NTF-005)' })
  testFallback(
    @Req() req: ApiRequest,
    @Body() body: { phone: string; text: string; forceSms?: boolean },
  ) {
    return this.notifications.sendWithSmsFallback(req.storeId!, body.phone, body.text, {
      forceSms: body.forceSms,
    });
  }
}
