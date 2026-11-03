import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DbStore } from '@matjary/database';
import { OwnerOrAdminOnly, Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { MarketingService } from './marketing.service.js';

@ApiTags('Marketing, Pixels & Store Settings')
@Controller('marketing')
@UseGuards(AuthGuard, RbacGuard)
export class MarketingController {
  constructor(private readonly marketing: MarketingService) {}

  @ApiBearerAuth()
  @Get('discounts')
  @RequirePermissions('marketing:view')
  @ApiOperation({ summary: 'List store discount codes' })
  listDiscounts(@Req() req: ApiRequest) {
    return this.marketing.listDiscountCodes(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('discounts')
  @RequirePermissions('marketing:create')
  @ApiOperation({ summary: 'Create percentage, fixed_amount, or free_shipping discount code' })
  createDiscount(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.marketing.createDiscountCode(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Put('discounts/:id/toggle')
  @RequirePermissions('marketing:edit')
  @ApiOperation({ summary: 'Enable or disable discount code' })
  toggleDiscount(@Req() req: ApiRequest, @Param('id') id: string, @Body() body: { active: boolean }) {
    return this.marketing.toggleDiscountCode(req.storeId!, req.user!.id, id, body.active);
  }

  @ApiBearerAuth()
  @Put('pixels')
  @RequirePermissions('marketing:edit')
  @ApiOperation({ summary: 'Configure Meta Pixel + CAPI, GA4, Google Ads, TikTok, and Snapchat pixels' })
  updatePixels(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.marketing.updatePixelsConfig(req.storeId!, req.user!.id, body);
  }

  @Public()
  @Post('pixels/capi-event')
  @ApiOperation({ summary: 'Ingest server-side Meta Conversions API e-commerce event' })
  ingestCapiEvent(
    @Req() req: ApiRequest,
    @Body()
    body: {
      eventName: 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';
      eventId?: string;
      customerPhone?: string;
      customerEmail?: string;
      valuePiasters?: number;
      contentIds?: string[];
    },
  ) {
    return this.marketing.enqueueMetaCapiEvent(req.storeId!, body.eventName, body);
  }

  @ApiBearerAuth()
  @Get('settings')
  @RequirePermissions('settings:view')
  @ApiOperation({ summary: 'Get store profile, payment rules, and 14% VAT tax settings' })
  getSettings(@Req() req: ApiRequest) {
    return this.marketing.getStoreSettings(req.storeId!);
  }

  @ApiBearerAuth()
  @Put('settings')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Update store profile, COD rules, and payment toggles' })
  updateSettings(
    @Req() req: ApiRequest,
    @Body()
    body: {
      name?: string;
      defaultLanguage?: 'ar' | 'en';
      enabledLanguages?: Array<'ar' | 'en'>;
      whatsappNumber?: string;
      contactEmail?: string;
      contactPhone?: string;
      address?: string;
      settings?: Partial<DbStore['settings']>;
    },
  ) {
    return this.marketing.updateStoreSettings(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Put('settings/tax')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Update Egyptian 14% VAT inclusive/exclusive settings' })
  updateTax(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.marketing.updateTaxSettings(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('settings/export')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Export all store data in open JSON format (FR-SET-007)' })
  exportStoreData(@Req() req: ApiRequest) {
    return this.marketing.exportFullStoreData(req.storeId!, req.user!.id);
  }

  // ============================================================================
  // Phase 2 — Growth Release: Abandoned Cart Recovery (FR-MKT-003, FR-WAP-010)
  // ============================================================================

  @Public()
  @Post('abandoned/track')
  @ApiOperation({ summary: 'Track abandoned checkout session (FR-MKT-003)' })
  trackAbandoned(
    @Req() req: ApiRequest,
    @Body()
    body: {
      customerPhone: string;
      customerName?: string;
      customerEmail?: string;
      marketingConsent?: boolean;
      items: Array<{ productId: string; variantId: string; title: string; pricePiasters: number; quantity: number }>;
      subtotalPiasters: number;
      recoveryDiscountCode?: string;
    },
  ) {
    return this.marketing.recordAbandonedCheckout(req.storeId!, body);
  }

  @ApiBearerAuth()
  @Get('abandoned')
  @RequirePermissions('marketing:view')
  @ApiOperation({ summary: 'List abandoned checkout sessions' })
  listAbandoned(@Req() req: ApiRequest, @Query('status') status?: string) {
    return this.marketing.listAbandonedCheckouts(req.storeId!, status);
  }

  @ApiBearerAuth()
  @Post('abandoned/:id/recover')
  @RequirePermissions('marketing:create')
  @ApiOperation({ summary: 'Trigger automated abandoned cart recovery via WhatsApp or Email (FR-WAP-010)' })
  recoverAbandoned(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body() body?: { channel?: 'whatsapp' | 'email'; discountCode?: string },
  ) {
    return this.marketing.triggerAbandonedCartRecovery(
      req.storeId!,
      id,
      body?.channel ?? 'whatsapp',
      body?.discountCode,
    );
  }
}
