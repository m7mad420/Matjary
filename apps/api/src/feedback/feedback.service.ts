import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../core/database.service.js';
import type { SubmitFeedbackDto, RecordTelemetryDto, TriageFeedbackDto } from './feedback.dto.js';
import type { DbFeedback } from '@matjary/database';

@Injectable()
export class FeedbackService {
  constructor(private readonly db: DatabaseService) {}

  submitFeedback(storeId: string | undefined, userId: string | undefined, dto: SubmitFeedbackDto): DbFeedback {
    return this.db.db.submitFeedback({
      storeId,
      userId,
      category: dto.category,
      rating: dto.rating,
      message: dto.message,
      screen: dto.screen,
      viewport: dto.viewport,
      userAgent: dto.userAgent,
    });
  }

  listFeedback(filter?: { category?: string; status?: string; storeId?: string }): DbFeedback[] {
    return this.db.db.listFeedback(filter);
  }

  triageFeedback(id: string, dto: TriageFeedbackDto): DbFeedback {
    return this.db.db.triageFeedback(id, dto.status, dto.resolutionNotes);
  }

  recordTelemetry(storeId: string | undefined, dto: RecordTelemetryDto) {
    return this.db.db.recordTelemetryEvent({
      storeId,
      event: dto.event,
      category: dto.category,
      properties: dto.properties,
    });
  }

  getBetaExitScorecard() {
    return this.db.db.computeBetaExitMetrics();
  }

  getBetaCohort() {
    return this.db.db.getBetaCohort();
  }

  convertBetaCohortToLaunch() {
    return this.db.db.convertBetaCohortToLaunchOffer('BETA_LAUNCH_OFFER');
  }

  setPublicSignupEnabled(enabled: boolean) {
    this.db.db.isPublicSignupEnabled = enabled;
    return { isPublicSignupEnabled: enabled };
  }

  getPublicSignupStatus() {
    return { isPublicSignupEnabled: this.db.db.isPublicSignupEnabled };
  }
}

