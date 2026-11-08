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
  @Post(['gateway/connect', 'paymob/connect'])
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Connect merchant payment gateway API keys encrypted in KMS Envelope Vault' })
  connectPaymob(
    @Req() req: ApiRequest,
    @Body()
    body: {
      apiKey: string;
      integrationIdCard?: string;
      integrationIdWallet?: string;
      hmacSecret?: string;
      iframeId?: string;
    },
  ) {
    return this.payments.connectPaymob(req.storeId!, req.user!.id, {
      apiKey: body.apiKey,
      integrationIdCard: body.integrationIdCard ?? 'default',
      integrationIdWallet: body.integrationIdWallet,
      hmacSecret: body.hmacSecret ?? 'secret_hmac_default',
      iframeId: body.iframeId,
    });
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
  @Post(['webhooks/gateway', 'webhook/gateway', 'webhooks/paymob', 'webhook/paymob'])
  @ApiOperation({ summary: 'Idempotent HMAC-SHA512 verified payment gateway webhook callback' })
  paymobWebhook(
    @Req() req: ApiRequest & { rawBody?: Buffer },
    @Body() body: unknown,
    @Query('hmac') hmacQuery?: string,
  ) {
    const raw =
      req.rawBody && req.rawBody.length > 0
        ? req.rawBody.toString('utf8')
        : typeof body === 'string'
          ? body
          : JSON.stringify(body);
    const sig = hmacQuery ?? getHeader(req, 'x-payment-hmac') ?? getHeader(req, 'x-paymob-hmac') ?? '';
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

  // ============================================================================
  // Phase 2 — Growth Release Endpoints
  // ============================================================================

  @ApiBearerAuth()
  @Post('kashier/connect')
  @OwnerOrAdminOnly()
  @ApiOperation({ summary: 'Connect merchant Kashier gateway credentials (FR-PAY-005 ext)' })
  connectKashier(
    @Req() req: ApiRequest,
    @Body() body: { merchantId: string; apiKey: string; secretKey: string },
  ) {
    return this.payments.connectKashier(req.storeId!, req.user!.id, body);
  }

  @Public()
  @Post('fawry/:orderId/reference')
  @ApiOperation({ summary: 'Generate Fawry pay-at-outlet reference code with expiry (FR-PAY-007)' })
  fawryReference(
    @Req() req: ApiRequest,
    @Param('orderId') orderId: string,
    @Body() body?: { expiryHours?: number },
  ) {
    return this.payments.createFawryReference(req.storeId!, orderId, body?.expiryHours);
  }

  @Public()
  @Get('bnpl/tenure')
  @ApiOperation({ summary: 'Calculate BNPL installment options (valU, Sympl, Souhoola) (FR-PAY-009)' })
  bnplTenure(
    @Query('amount') amount: string,
    @Query('provider') provider?: 'valu' | 'sympl' | 'souhoola',
  ) {
    return this.payments.calculateBnplTenure(parseInt(amount || '0', 10), provider);
  }

  @Public()
  @Post('bnpl/:orderId/checkout')
  @ApiOperation({ summary: 'Complete BNPL installment checkout (FR-PAY-009)' })
  bnplCheckout(
    @Req() req: ApiRequest,
    @Param('orderId') orderId: string,
    @Body() body: { provider: 'valu' | 'sympl' | 'souhoola'; tenureMonths: number; phone: string; otp: string },
  ) {
    return this.payments.checkoutBnpl(req.storeId!, orderId, body);
  }

  @Public()
  @Get('cod/deposit-calc')
  @ApiOperation({ summary: 'Calculate COD partial deposit requirements (FR-PAY-013)' })
  codDepositCalc(
    @Req() req: ApiRequest,
    @Query('amount') amount: string,
  ) {
    return this.payments.calculateCodPartialDeposit(req.storeId!, parseInt(amount || '0', 10));
  }

  @Public()
  @Post('cod/otp/request')
  @ApiOperation({ summary: 'Request 4-digit OTP for COD checkout verification (FR-PAY-016)' })
  requestCodOtp(
    @Req() req: ApiRequest,
    @Body() body: { phone: string },
  ) {
    return this.payments.requestCodCheckoutOtp(req.storeId!, body.phone);
  }

  @Public()
  @Post('cod/otp/verify')
  @ApiOperation({ summary: 'Verify COD checkout OTP (FR-PAY-016)' })
  verifyCodOtp(
    @Req() req: ApiRequest,
    @Body() body: { phone: string; code: string },
  ) {
    const valid = this.payments.verifyCodCheckoutOtp(req.storeId!, body.phone, body.code);
    return { valid };
  }
}
