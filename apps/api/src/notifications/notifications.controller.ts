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
}
