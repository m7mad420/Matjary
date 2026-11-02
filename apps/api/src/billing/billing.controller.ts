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
}
