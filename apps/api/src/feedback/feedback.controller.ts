import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { FeedbackService } from './feedback.service.js';
import { Public } from '../core/auth.decorators.js';
import type { ApiRequest } from '../core/types.js';
import type { SubmitFeedbackDto, RecordTelemetryDto, TriageFeedbackDto } from './feedback.dto.js';

@Controller('beta')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Public()
  @Post('feedback')
  submitFeedback(@Req() req: ApiRequest, @Body() body: SubmitFeedbackDto) {
    const storeId = req.storeId;
    const userId = req.session?.userId;
    return this.feedbackService.submitFeedback(storeId, userId, body);
  }

  @Public()
  @Get('feedback')
  listFeedback(
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('storeId') storeId?: string,
  ) {
    return this.feedbackService.listFeedback({ category, status, storeId });
  }

  @Public()
  @Patch('feedback/:id/triage')
  triageFeedback(@Param('id') id: string, @Body() body: TriageFeedbackDto) {
    return this.feedbackService.triageFeedback(id, body);
  }

  @Public()
  @Post('telemetry')
  recordTelemetry(@Req() req: ApiRequest, @Body() body: RecordTelemetryDto) {
    return this.feedbackService.recordTelemetry(req.storeId, body);
  }

  @Public()
  @Get('scorecard')
  getScorecard() {
    return this.feedbackService.getBetaExitScorecard();
  }

  @Public()
  @Get('cohort')
  getCohort() {
    return this.feedbackService.getBetaCohort();
  }

  @Public()
  @Post('convert-launch')
  convertCohortToLaunch() {
    return this.feedbackService.convertBetaCohortToLaunch();
  }

  @Public()
  @Post('public-signup')
  setPublicSignup(@Body('enabled') enabled: boolean) {
    return this.feedbackService.setPublicSignupEnabled(Boolean(enabled));
  }

  @Public()
  @Get('public-signup')
  getPublicSignupStatus() {
    return this.feedbackService.getPublicSignupStatus();
  }
}
