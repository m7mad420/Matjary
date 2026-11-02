import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OwnerOrAdminOnly, Public, RequirePermissions } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import { getHeader, type ApiRequest } from '../core/types.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('Payments, Paymob & InstaPay')
@Controller('payments')
@UseGuards(AuthGuard, RbacGuard)
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @ApiBearerAuth()
  @Post('paymob/connect')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Connect merchant Paymob API keys encrypted in KMS Envelope Vault' })
  connectPaymob(
    @Req() req: ApiRequest,
    @Body()
    body: {
      apiKey: string;
      integrationIdCard: string;
      integrationIdWallet?: string;
      hmacSecret: string;
      iframeId?: string;
    },
  ) {
    return this.payments.connectPaymob(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get()
  @RequirePermissions('orders:view')
  @ApiOperation({ summary: 'List store payment transactions' })
  listPayments(@Req() req: ApiRequest) {
    return this.payments.listPayments(req.storeId!);
  }

  @Public()
  @Post('instapay/:orderId/receipt')
  @ApiOperation({ summary: 'Customer uploads InstaPay payment transfer receipt' })
  uploadReceipt(
    @Req() req: ApiRequest,
    @Param('orderId') orderId: string,
    @Body() body: { receiptUrl: string },
  ) {
    return this.payments.uploadInstapayReceipt(req.storeId!, orderId, body?.receiptUrl ?? '');
  }

  @ApiBearerAuth()
  @Post('instapay/:orderId/verify')
  @RequirePermissions('orders:edit')
  @ApiOperation({ summary: 'Merchant confirms or rejects manual InstaPay payment' })
  verifyInstapay(
    @Req() req: ApiRequest,
    @Param('orderId') orderId: string,
    @Body() body: { approved: boolean; notes?: string },
  ) {
    return this.payments.verifyInstapayPayment(
      req.storeId!,
      req.user!.id,
      orderId,
      body.approved,
      body.notes,
    );
  }

  @Public()
  @Post('webhooks/paymob')
  @ApiOperation({ summary: 'Idempotent HMAC-SHA512 verified Paymob webhook callback' })
  paymobWebhook(
    @Req() req: ApiRequest,
    @Body() body: unknown,
    @Query('hmac') hmacQuery?: string,
  ) {
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    const sig = hmacQuery ?? getHeader(req, 'x-paymob-hmac') ?? '';
    return this.payments.handlePaymobWebhook(raw, sig, req.storeId);
  }

  @ApiBearerAuth()
  @Post('orders/:orderId/refund')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Issue full or partial refund for an order payment' })
  refund(
    @Req() req: ApiRequest,
    @Param('orderId') orderId: string,
    @Body() body?: { amountPiasters?: number; reason?: string },
  ) {
    return this.payments.refundOrderPayment(
      req.storeId!,
      req.user!.id,
      orderId,
      body?.amountPiasters,
      body?.reason,
    );
  }
}
