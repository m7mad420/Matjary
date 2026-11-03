import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OwnerOrAdminOnly, Public } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { BillingService } from './billing.service.js';

@ApiTags('Subscriptions & Billing')
@Controller('billing')
@UseGuards(AuthGuard, RbacGuard)
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Public()
  @Get('plans')
  @ApiOperation({ summary: 'List available Matjary subscription plans, pricing, and limits' })
  listPlans() {
    return this.billing.listPlans();
  }

  @ApiBearerAuth()
  @Get('overview')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Get store subscription overview, plan usage vs limits, and invoices' })
  getOverview(@Req() req: ApiRequest) {
    return this.billing.getSubscriptionOverview(req.storeId!);
  }

  @ApiBearerAuth()
  @Post('change-plan')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Upgrade plan immediately (prorated) or schedule end-of-cycle downgrade' })
  changePlan(
    @Req() req: ApiRequest,
    @Body()
    body: {
      targetPlanCode: 'starter' | 'growth' | 'pro';
      billingCycle?: 'monthly' | 'quarterly' | 'annual';
      paymentMethod: 'card' | 'wallet' | 'fawry';
      savedCardToken?: string;
    },
  ) {
    return this.billing.changePlan(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('invoices/:id')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Download 14% VAT tax-compliant subscription invoice' })
  getInvoice(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.billing.getSubscriptionTaxInvoiceDocument(req.storeId!, id);
  }

  @ApiBearerAuth()
  @Post('invoices/:id/submit-eta')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Submit subscription invoice to Egyptian Tax Authority (ETA) (FR-SUB-012)' })
  submitInvoiceToEta(@Req() req: ApiRequest, @Param('id') id: string) {
    return this.billing.submitInvoiceToEta(req.storeId!, id);
  }

  @ApiBearerAuth()
  @Post('coupons/apply')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Apply coupon code to subscription renewal / upgrade (FR-SUB-010)' })
  applyCoupon(@Body() body: { code: string; planPiasters: number }) {
    return this.billing.applySubscriptionCoupon(body?.code, body?.planPiasters);
  }

  @ApiBearerAuth()
  @Post('referral/apply')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Apply merchant referral code for credit bonus (FR-SUB-010)' })
  applyReferral(@Req() req: ApiRequest, @Body() body: { referralCode: string }) {
    return this.billing.applyReferralCode(req.storeId!, body?.referralCode);
  }

  @ApiBearerAuth()
  @Post('addons/purchase')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Purchase subscription add-on (WhatsApp bundles, staff seats, themes) (FR-SUB-011)' })
  purchaseAddon(
    @Req() req: ApiRequest,
    @Body() body: { type: 'whatsapp_bundle' | 'staff_seats' | 'premium_theme'; quantity: number },
  ) {
    return this.billing.purchaseAddon(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('addons')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'List active subscription add-ons (FR-SUB-011)' })
  listAddons(@Req() req: ApiRequest) {
    return this.billing.listStoreAddons(req.storeId!);
  }
}
