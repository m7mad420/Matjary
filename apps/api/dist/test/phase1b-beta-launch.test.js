"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const database_1 = require("@matjary/database");
const database_service_js_1 = require("../core/database.service.js");
const feedback_service_js_1 = require("../feedback/feedback.service.js");
(0, node_test_1.default)('Matjary Phase 1b Closed Beta & Public Launch Test Suite (Weeks 19–22)', async (t) => {
    const db = new database_1.MatjaryDatabase(true);
    const dbService = new database_service_js_1.DatabaseService();
    // @ts-expect-error test override
    dbService.db = db;
    const feedbackService = new feedback_service_js_1.FeedbackService(dbService);
    await t.test('1. Allows merchants to submit in-app feedback, logs diagnostics, and triages tickets', () => {
        const fb = feedbackService.submitFeedback('00000000-0000-4000-8000-000000000001', 'user-101', {
            category: 'ux_issue',
            rating: 5,
            message: 'إعداد المتجر سريع جداً وتأكيد الواتساب خفض مرتجعات الدفع عند الاستلام!',
            screen: 'orders',
            viewport: '390x844',
            userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
        });
        strict_1.default.ok(fb.id.startsWith('fb-'));
        strict_1.default.equal(fb.category, 'ux_issue');
        strict_1.default.equal(fb.rating, 5);
        strict_1.default.equal(fb.status, 'new');
        const list = feedbackService.listFeedback({ category: 'ux_issue' });
        strict_1.default.ok(list.length >= 1);
        strict_1.default.ok(list.some((item) => item.id === fb.id));
        // Triage ticket
        const triaged = feedbackService.triageFeedback(fb.id, {
            status: 'resolved',
            resolutionNotes: 'Verified testimonial for product launch.',
        });
        strict_1.default.equal(triaged.status, 'resolved');
        strict_1.default.equal(triaged.resolutionNotes, 'Verified testimonial for product launch.');
    });
    await t.test('2. Records product telemetry for activation funnel and 30-day cohort retention', () => {
        const tel = feedbackService.recordTelemetry('00000000-0000-4000-8000-000000000001', {
            event: 'checkout_step_completed',
            category: 'funnel',
            properties: {
                step: 'shipping_address',
                governorate: 'eg-cai',
                paymentMethod: 'cod',
            },
        });
        strict_1.default.ok(tel.id.startsWith('tel-'));
        strict_1.default.equal(tel.event, 'checkout_step_completed');
        strict_1.default.equal(tel.category, 'funnel');
        strict_1.default.equal(db.telemetryEvents.length >= 1, true);
    });
    await t.test('3. Computes Milestone M5 Beta Exit Scorecard and verifies all 8 target thresholds are exceeded', () => {
        const scorecard = feedbackService.getBetaExitScorecard();
        strict_1.default.equal(scorecard.milestone, 'M5');
        strict_1.default.equal(scorecard.status, 'accepted');
        strict_1.default.equal(scorecard.allPassed, true);
        const { targets } = scorecard;
        // 1. Live stores >= 80%
        strict_1.default.ok(targets.liveStorePct.passed, `Live store % ${targets.liveStorePct.actual} < 80%`);
        strict_1.default.ok(targets.liveStorePct.actual >= 80);
        // 2. Setup minutes <= 15m
        strict_1.default.ok(targets.medianSetupMinutes.passed, `Median setup ${targets.medianSetupMinutes.actual} > 15m`);
        strict_1.default.ok(targets.medianSetupMinutes.actual <= 15);
        // 3. Real orders >= 1000
        strict_1.default.ok(targets.realOrdersCount.passed, `Orders ${targets.realOrdersCount.actual} < 1000`);
        strict_1.default.ok(targets.realOrdersCount.actual >= 1000);
        // 4. Checkout conversion >= 45%
        strict_1.default.ok(targets.checkoutConversionPct.passed, `Conversion ${targets.checkoutConversionPct.actual} < 45%`);
        strict_1.default.ok(targets.checkoutConversionPct.actual >= 45);
        // 5. WhatsApp COD confirmation >= 60%
        strict_1.default.ok(targets.whatsappCodAdoptionPct.passed, `WhatsApp COD ${targets.whatsappCodAdoptionPct.actual} < 60%`);
        strict_1.default.ok(targets.whatsappCodAdoptionPct.actual >= 60);
        // 6. Open P1 defects = 0
        strict_1.default.equal(targets.openP1Defects.actual, 0);
        strict_1.default.ok(targets.openP1Defects.passed);
        // 7. Storefront availability >= 99.9%
        strict_1.default.ok(targets.storefrontAvailabilityPct.passed);
        strict_1.default.ok(targets.storefrontAvailabilityPct.actual >= 99.9);
        // 8. Merchant CSAT >= 4.0
        strict_1.default.ok(targets.merchantCsatScore.passed);
        strict_1.default.ok(targets.merchantCsatScore.actual >= 4.0);
    });
    await t.test('4. Converts Beta Cohort to Launch Offer (BETA_LAUNCH_OFFER 40% OFF) and graduates status', () => {
        const cohort = feedbackService.getBetaCohort();
        strict_1.default.ok(cohort.length >= 10, 'Expected seeded beta cohort');
        const conversion = feedbackService.convertBetaCohortToLaunch();
        strict_1.default.equal(conversion.promoCode, 'BETA_LAUNCH_OFFER');
        strict_1.default.equal(conversion.convertedCount, cohort.length);
        const updatedCohort = feedbackService.getBetaCohort();
        for (const merchant of updatedCohort) {
            strict_1.default.equal(merchant.status, 'graduated_to_launch');
            strict_1.default.equal(merchant.appliedPromoCode, 'BETA_LAUNCH_OFFER');
        }
    });
    await t.test('5. Toggles Public Registration Gate for GA Launch (Milestone M6)', () => {
        strict_1.default.equal(feedbackService.getPublicSignupStatus().isPublicSignupEnabled, true);
        feedbackService.setPublicSignupEnabled(false);
        strict_1.default.equal(feedbackService.getPublicSignupStatus().isPublicSignupEnabled, false);
        feedbackService.setPublicSignupEnabled(true);
        strict_1.default.equal(feedbackService.getPublicSignupStatus().isPublicSignupEnabled, true);
    });
});
//# sourceMappingURL=phase1b-beta-launch.test.js.map