import { Body, Controller, Get, Post, Put, Query, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OwnerOrAdminOnly, Public } from '../core/auth.decorators.js';
import { AuthGuard, RbacGuard } from '../core/guards.js';
import type { ApiRequest } from '../core/types.js';
import { OnboardingService } from './onboarding.service.js';

@ApiTags('Onboarding & Auth')
@Controller('onboarding')
@UseGuards(AuthGuard, RbacGuard)
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Public()
  @Post('signup/mobile')
  @ApiOperation({ summary: 'Merchant sign-up via Egyptian mobile number + OTP' })
  signUpMobile(@Body() body: unknown) {
    return this.onboarding.signUpMobile(body);
  }

  @Public()
  @Post('signup/email')
  @ApiOperation({ summary: 'Merchant sign-up via email + password + mobile' })
  signUpEmail(@Body() body: unknown) {
    return this.onboarding.signUpEmail(body);
  }

  @Public()
  @Post('auth/google')
  @ApiOperation({ summary: 'Merchant sign-in / sign-up via Google ID Token' })
  googleSignIn(@Body() body: unknown) {
    return this.onboarding.googleSignIn(body);
  }

  @Public()
  @Post('auth/login')
  @ApiOperation({ summary: 'Login with mobile or email and password' })
  login(@Body() body: unknown) {
    return this.onboarding.login(body);
  }

  @ApiBearerAuth()
  @Post('auth/logout')
  @ApiOperation({ summary: 'Revoke current session token' })
  logout(@Req() req: ApiRequest) {
    if (!req.session) throw new UnauthorizedException();
    return this.onboarding.logout(req.session.token);
  }

  @Public()
  @Post('otp/send')
  @ApiOperation({ summary: 'Send SMS OTP with 5-attempt/15-min rate limiting and provider failover' })
  sendOtp(@Body() body: { phone: string }) {
    return this.onboarding.sendMobileOtp(body?.phone ?? '');
  }

  @Public()
  @Post('otp/verify')
  @ApiOperation({ summary: 'Verify 6-digit SMS OTP' })
  verifyOtp(@Body() body: unknown) {
    return this.onboarding.verifyMobileOtp(body);
  }

  @ApiBearerAuth()
  @Post('email/send-verification')
  @ApiOperation({ summary: 'Send email verification link via Amazon SES' })
  sendEmailVerification(@Req() req: ApiRequest) {
    return this.onboarding.sendEmailVerification(req.user!.id);
  }

  @Public()
  @Get('email/verify')
  @ApiOperation({ summary: 'Verify email verification token' })
  verifyEmail(@Query('token') token: string) {
    return this.onboarding.verifyEmailToken(token ?? '');
  }

  @Public()
  @Post('password-reset/request')
  @ApiOperation({ summary: 'Request password reset via email link or SMS OTP' })
  requestPasswordReset(@Body() body: unknown) {
    return this.onboarding.requestPasswordReset(body);
  }

  @Public()
  @Post('password-reset/confirm')
  @ApiOperation({ summary: 'Confirm password reset and update scrypt password hash' })
  confirmPasswordReset(@Body() body: unknown) {
    return this.onboarding.confirmPasswordReset(body);
  }

  @Public()
  @Get('subdomain/check')
  @ApiOperation({ summary: 'Real-time subdomain uniqueness and reserved-words validation' })
  checkSubdomain(@Query('subdomain') subdomain: string) {
    return this.onboarding.checkSubdomainAvailability(subdomain ?? '');
  }

  @ApiBearerAuth()
  @Post('wizard/complete')
  @ApiOperation({ summary: 'Complete Store Setup Wizard and auto-provision store, theme, legal pages, trial, COD' })
  completeWizard(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.onboarding.completeStoreWizard(req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('checklist')
  @ApiOperation({ summary: 'Get 6-step onboarding checklist progress' })
  getChecklist(@Req() req: ApiRequest) {
    return this.onboarding.getChecklist(req.storeId!);
  }

  @ApiBearerAuth()
  @OwnerOrAdminOnly()
  @Post('launch')
  @ApiOperation({ summary: 'Launch store (disables maintenance lock once owner phone verified)' })
  launchStore(@Req() req: ApiRequest) {
    return this.onboarding.launchStore(req.storeId!, req.user!.id);
  }

  @ApiBearerAuth()
  @OwnerOrAdminOnly()
  @Put('maintenance')
  @ApiOperation({ summary: 'Toggle password-protected maintenance mode' })
  setMaintenanceMode(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.onboarding.setMaintenanceMode(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @OwnerOrAdminOnly()
  @Post('close-store')
  @ApiOperation({ summary: 'Request store closure with 30-day permanent deletion grace period' })
  requestClosure(@Req() req: ApiRequest, @Body() body: unknown) {
    return this.onboarding.requestStoreClosure(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Post('2fa/enable')
  @ApiOperation({ summary: 'Initiate 2FA setup for merchant account (FR-ONB-011)' })
  enable2FA(@Req() req: ApiRequest, @Body() body?: { type?: 'authenticator' | 'otp' }) {
    return this.onboarding.enable2FA(req.user!.id, body?.type);
  }

  @ApiBearerAuth()
  @Post('2fa/verify')
  @ApiOperation({ summary: 'Verify and activate 2FA for merchant account (FR-ONB-011)' })
  verify2FA(@Req() req: ApiRequest, @Body() body: { code: string }) {
    return this.onboarding.verifyAndActivate2FA(req.user!.id, body?.code);
  }

  @ApiBearerAuth()
  @Post('2fa/disable')
  @ApiOperation({ summary: 'Disable 2FA for merchant account' })
  disable2FA(@Req() req: ApiRequest, @Body() body: { code: string }) {
    return this.onboarding.disable2FA(req.user!.id, body?.code);
  }

  @ApiBearerAuth()
  @Post('verification/business')
  @ApiOperation({ summary: 'Submit CR, tax card, or ID for business verification (FR-ONB-009)' })
  submitVerification(@Req() req: ApiRequest, @Body() body: any) {
    return this.onboarding.submitBusinessVerification(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('verification/business')
  @ApiOperation({ summary: 'Get business verification status' })
  getVerification(@Req() req: ApiRequest) {
    return this.onboarding.getBusinessVerification(req.storeId!);
  }

  @ApiBearerAuth()
  @OwnerOrAdminOnly()
  @Post('ownership/transfer')
  @ApiOperation({ summary: 'Transfer store ownership to another user (FR-ACC-006)' })
  transferOwnership(@Req() req: ApiRequest, @Body() body: { targetEmailOrPhone: string }) {
    return this.onboarding.transferStoreOwnership(req.storeId!, req.user!.id, body?.targetEmailOrPhone);
  }

  @ApiBearerAuth()
  @OwnerOrAdminOnly()
  @Put('settings/checkout')
  @ApiOperation({ summary: 'Update configurable checkout fields and numerals preference (FR-SET-004, FR-SET-005)' })
  updateCheckoutSettings(@Req() req: ApiRequest, @Body() body: any) {
    return this.onboarding.updateCheckoutSettings(req.storeId!, req.user!.id, body);
  }

  @ApiBearerAuth()
  @Get('settings/checkout')
  @ApiOperation({ summary: 'Get checkout settings and numerals preference' })
  getCheckoutSettings(@Req() req: ApiRequest) {
    return this.onboarding.getCheckoutSettings(req.storeId!);
  }
}
