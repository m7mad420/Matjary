import type { BetaFeedbackInput, TelemetryEventInput } from '@matjary/schemas';
export type SubmitFeedbackDto = BetaFeedbackInput;
export type RecordTelemetryDto = TelemetryEventInput;
export interface TriageFeedbackDto {
    status: 'new' | 'triaged' | 'in_progress' | 'resolved' | 'closed';
    resolutionNotes?: string;
}
//# sourceMappingURL=feedback.dto.d.ts.map