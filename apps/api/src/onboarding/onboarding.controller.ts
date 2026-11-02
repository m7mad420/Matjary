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
}
