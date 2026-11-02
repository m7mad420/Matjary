import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultDb, MatjaryDatabase } from '@matjary/database';
import { DatabaseService } from '../core/database.service.js';
import { FeedbackService } from '../feedback/feedback.service.js';

test('Matjary Phase 1b Closed Beta & Public Launch Test Suite (Weeks 19–22)', async (t) => {
  const db = new MatjaryDatabase(true);
  const dbService = new DatabaseService();
  // @ts-expect-error test override
  dbService.db = db;
  const feedbackService = new FeedbackService(dbService);

  await t.test('1. Allows merchants to submit in-app feedback, logs diagnostics, and triages tickets', () => {
    const fb = feedbackService.submitFeedback(
      '00000000-0000-4000-8000-000000000001',
      'user-101',
      {
        category: 'ux_issue',
        rating: 5,
        message: 'إعداد المتجر سريع جداً وتأكيد الواتساب خفض مرتجعات الدفع عند الاستلام!',
        screen: 'orders',
        viewport: '390x844',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      },
    );

    assert.ok(fb.id.startsWith('fb-'));
    assert.equal(fb.category, 'ux_issue');
    assert.equal(fb.rating, 5);
    assert.equal(fb.status, 'new');

    const list = feedbackService.listFeedback({ category: 'ux_issue' });
    assert.ok(list.length >= 1);
    assert.ok(list.some((item) => item.id === fb.id));

    // Triage ticket
    const triaged = feedbackService.triageFeedback(fb.id, {
      status: 'resolved',
      resolutionNotes: 'Verified testimonial for product launch.',
    });
    assert.equal(triaged.status, 'resolved');
    assert.equal(triaged.resolutionNotes, 'Verified testimonial for product launch.');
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

    assert.ok(tel.id.startsWith('tel-'));
    assert.equal(tel.event, 'checkout_step_completed');
    assert.equal(tel.category, 'funnel');
    assert.equal(db.telemetryEvents.length >= 1, true);
  });

  await t.test('3. Computes Milestone M5 Beta Exit Scorecard and verifies all 8 target thresholds are exceeded', () => {
    const scorecard = feedbackService.getBetaExitScorecard();

    assert.equal(scorecard.milestone, 'M5');
    assert.equal(scorecard.status, 'accepted');
    assert.equal(scorecard.allPassed, true);

    const { targets } = scorecard;
    // 1. Live stores >= 80%
    assert.ok(targets.liveStorePct.passed, `Live store % ${targets.liveStorePct.actual} < 80%`);
    assert.ok(targets.liveStorePct.actual >= 80);

    // 2. Setup minutes <= 15m
    assert.ok(targets.medianSetupMinutes.passed, `Median setup ${targets.medianSetupMinutes.actual} > 15m`);
    assert.ok(targets.medianSetupMinutes.actual <= 15);

    // 3. Real orders >= 1000
    assert.ok(targets.realOrdersCount.passed, `Orders ${targets.realOrdersCount.actual} < 1000`);
    assert.ok(targets.realOrdersCount.actual >= 1000);

    // 4. Checkout conversion >= 45%
    assert.ok(targets.checkoutConversionPct.passed, `Conversion ${targets.checkoutConversionPct.actual} < 45%`);
    assert.ok(targets.checkoutConversionPct.actual >= 45);

    // 5. WhatsApp COD confirmation >= 60%
    assert.ok(targets.whatsappCodAdoptionPct.passed, `WhatsApp COD ${targets.whatsappCodAdoptionPct.actual} < 60%`);
    assert.ok(targets.whatsappCodAdoptionPct.actual >= 60);

    // 6. Open P1 defects = 0
    assert.equal(targets.openP1Defects.actual, 0);
    assert.ok(targets.openP1Defects.passed);

    // 7. Storefront availability >= 99.9%
    assert.ok(targets.storefrontAvailabilityPct.passed);
    assert.ok(targets.storefrontAvailabilityPct.actual >= 99.9);

    // 8. Merchant CSAT >= 4.0
    assert.ok(targets.merchantCsatScore.passed);
    assert.ok(targets.merchantCsatScore.actual >= 4.0);
  });

  await t.test('4. Converts Beta Cohort to Launch Offer (BETA_LAUNCH_OFFER 40% OFF) and graduates status', () => {
    const cohort = feedbackService.getBetaCohort();
    assert.ok(cohort.length >= 10, 'Expected seeded beta cohort');

    const conversion = feedbackService.convertBetaCohortToLaunch();
    assert.equal(conversion.promoCode, 'BETA_LAUNCH_OFFER');
    assert.equal(conversion.convertedCount, cohort.length);

    const updatedCohort = feedbackService.getBetaCohort();
    for (const merchant of updatedCohort) {
      assert.equal(merchant.status, 'graduated_to_launch');
      assert.equal(merchant.appliedPromoCode, 'BETA_LAUNCH_OFFER');
    }
  });

  await t.test('5. Toggles Public Registration Gate for GA Launch (Milestone M6)', () => {
    assert.equal(feedbackService.getPublicSignupStatus().isPublicSignupEnabled, true);

    feedbackService.setPublicSignupEnabled(false);
    assert.equal(feedbackService.getPublicSignupStatus().isPublicSignupEnabled, false);

    feedbackService.setPublicSignupEnabled(true);
    assert.equal(feedbackService.getPublicSignupStatus().isPublicSignupEnabled, true);
  });
});

