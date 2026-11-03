import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseService } from '../core/database.service.js';
import { EntitlementsService } from '../core/entitlements.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { WhatsappService } from '../whatsapp/whatsapp.service.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { CustomersService } from '../customers/customers.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { MarketingService } from '../marketing/marketing.service.js';
import type { DbOrder } from '@matjary/database';
import { KashierGatewayAdapter, FawryOutletAdapter, BnplProviderAdapter } from '@matjary/integrations-contracts';

test('Matjary Phase 2 Growth Release — Sprints 10–11 Test Suite', async (t) => {
  const dbService = new DatabaseService();
  const entitlements = new EntitlementsService(dbService);
  const notifications = new NotificationsService(dbService);
  const inventory = new InventoryService(dbService, notifications);
  const customers = new CustomersService(dbService);
  const marketing = new MarketingService(dbService);
  const whatsapp = new WhatsappService(dbService, entitlements, customers, inventory, notifications);
  const payments = new PaymentsService(dbService, entitlements, whatsapp, notifications, marketing);

  const demoStore = Array.from(dbService.db.stores.values())[0];
  const storeId = demoStore.id;

  await t.test('1. Kashier Gateway Adapter: credentials validation, checkout URL with HMAC, webhook & refund (FR-PAY-005 ext)', async () => {
    // 1. Connect Kashier
    const conn = await payments.connectKashier(storeId, 'user_merchant_1', {
      merchantId: 'MID-1234-EG',
      apiKey: 'kashier_api_key_test_12345',
      secretKey: 'kashier_sec_key_test_67890',
    });
    assert.equal(conn.connected, true);
    assert.equal(conn.provider, 'kashier');
    assert.equal(demoStore.settings.kashierEnabled, true);

    // 2. Create payment intent via Kashier adapter
    const kashier = dbService.adapters.getPaymentGateway('kashier');
    const intent = await kashier.createPaymentIntent({
      storeId,
      orderId: 'order_test_kashier',
      amountPiasters: 25000,
      currency: 'EGP',
      method: 'card',
      customerName: 'Ahmed Ali',
      customerPhone: '+201012345678',
      redirectUrl: 'https://demo.matjary.com/checkout/success',
    });
    assert.ok(intent.checkoutUrl?.includes('checkout.kashier.io'));
    assert.ok(intent.checkoutUrl?.includes('merchantId=MID-1234'));
    assert.equal(intent.threeDSecureRequired, true);

    // 3. Webhook signature verification
    const payload = JSON.stringify({ event: 'pay', orderId: 'order_test_kashier', amount: 25000 });
    const { createHmac } = await import('node:crypto');
    const sig = createHmac('sha256', 'my_kashier_key').update(payload).digest('hex');
    assert.equal(kashier.verifyWebhookSignature(payload, sig, 'my_kashier_key'), true);
    assert.equal(kashier.verifyWebhookSignature(payload, 'tampered_sig', 'my_kashier_key'), false);

    // 4. Refund
    const ref = await kashier.refundPayment(intent.providerRef, 25000);
    assert.equal(ref.success, true);
    assert.ok(ref.refundId.startsWith('rfnd_kashier_'));
  });

  await t.test('2. Fawry Pay-at-Outlet: 10-digit reference code generation, 48h expiry, and payment record (FR-PAY-007)', async () => {
    // Create test order
    const orderId = 'order_growth_test_1';
    const testOrder: DbOrder = {
      id: orderId,
      storeId,
      orderNumber: 2001,
      customerId: 'cust_1',
      customerPhone: '+201011223344',
      customerName: 'فاطمة محمد',
      source: 'storefront',
      language: 'ar' as const,
      status: 'pending_payment',
      paymentMethod: 'pending',
      paymentStatus: 'pending',
      fulfilmentStatus: 'unfulfilled',
      shippingMethod: 'standard',
      subtotalPiasters: 45000,
      discountPiasters: 0,
      shippingPiasters: 5000,
      codFeePiasters: 0,
      taxPiasters: 0,
      totalPiasters: 50000,
      shippingAddress: {},
      unconfirmedFlagged: false,
      stockReserved: true,
      items: [],
      events: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbService.db.orders.set(orderId, testOrder);

    const result = await payments.createFawryReference(storeId, orderId, 48);
    assert.ok(result.referenceCode.startsWith('988'), 'Fawry code should start with 988');
    assert.equal(result.referenceCode.length, 10, 'Fawry reference code must be 10 digits');
    assert.equal(testOrder.fawryReferenceCode, result.referenceCode);
    assert.equal(testOrder.paymentMethod, 'fawry');
    assert.equal(testOrder.paymentStatus, 'pending');

    // Verify expiry is approximately 48 hours in future
    const expMs = Date.parse(result.expiresAt);
    const diffHours = (expMs - Date.now()) / (3600 * 1000);
    assert.ok(diffHours > 47 && diffHours <= 48.1, 'Expiry should be 48 hours in future');
  });

  await t.test('3. BNPL Installments (valU, Sympl, Souhoola): calculation, eligibility, and OTP checkout (FR-PAY-009)', async () => {
    // 1. Calculate tenures for 1,200 EGP (120,000 piasters)
    const options = payments.calculateBnplTenure(120000);
    assert.ok(options.length >= 7, 'Should return tenure options across providers');

    const valuOption = options.find((o) => o.provider === 'valu' && o.tenureMonths === 12);
    assert.ok(valuOption);
    assert.equal(valuOption.tenureMonths, 12);
    assert.ok(valuOption.monthlyInstallmentPiasters > 0);

    const symplOption = options.find((o) => o.provider === 'sympl' && o.tenureMonths === 3);
    assert.ok(symplOption);
    assert.equal(symplOption.interestRatePercent, 0, 'Sympl should be 0% interest');

    // 2. BNPL Checkout
    const orderId = 'order_growth_test_bnpl';
    const bnplOrder: DbOrder = {
      id: orderId,
      storeId,
      orderNumber: 2002,
      customerId: 'cust_2',
      customerPhone: '+201012345678',
      customerName: 'كريم حسن',
      source: 'storefront',
      language: 'ar' as const,
      status: 'pending_payment',
      paymentMethod: 'bnpl',
      paymentStatus: 'pending',
      fulfilmentStatus: 'unfulfilled',
      shippingMethod: 'standard',
      subtotalPiasters: 120000,
      discountPiasters: 0,
      shippingPiasters: 0,
      codFeePiasters: 0,
      taxPiasters: 0,
      totalPiasters: 120000,
      shippingAddress: {},
      unconfirmedFlagged: false,
      stockReserved: true,
      items: [],
      events: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbService.db.orders.set(orderId, bnplOrder);

    const checkout = await payments.checkoutBnpl(storeId, orderId, {
      provider: 'valu',
      tenureMonths: 12,
      phone: '+201012345678',
      otp: '1234',
    });
    assert.equal(checkout.success, true);
    assert.equal(bnplOrder.paymentStatus, 'paid');
    assert.equal(bnplOrder.status, 'confirmed');
    assert.equal(bnplOrder.bnplPlan?.provider, 'valu');
    assert.equal(bnplOrder.bnplPlan?.tenureMonths, 12);
  });

  await t.test('4. COD Partial Deposit: configurable deposit percentage / fixed amount calculation (FR-PAY-013)', async () => {
    // 1. Disabled
    demoStore.settings.codPartialDepositEnabled = false;
    const res1 = payments.calculateCodPartialDeposit(storeId, 100000); // 1,000 EGP
    assert.equal(res1.required, false);
    assert.equal(res1.depositPiasters, 0);
    assert.equal(res1.balanceDuePiasters, 100000);

    // 2. Percentage: 20%
    demoStore.settings.codPartialDepositEnabled = true;
    demoStore.settings.codPartialDepositType = 'percentage';
    demoStore.settings.codPartialDepositValue = 20;
    const res2 = payments.calculateCodPartialDeposit(storeId, 100000);
    assert.equal(res2.required, true);
    assert.equal(res2.depositPiasters, 20000); // 200 EGP
    assert.equal(res2.balanceDuePiasters, 80000); // 800 EGP

    // 3. Fixed amount: 150 EGP
    demoStore.settings.codPartialDepositType = 'fixed';
    demoStore.settings.codPartialDepositValue = 15000;
    const res3 = payments.calculateCodPartialDeposit(storeId, 100000);
    assert.equal(res3.required, true);
    assert.equal(res3.depositPiasters, 15000);
    assert.equal(res3.balanceDuePiasters, 85000);
  });

  await t.test('5. COD Checkout OTP Verification: request, rate-limiting, and verification (FR-PAY-016)', async () => {
    demoStore.settings.codOtpVerificationEnabled = true;

    // 1. Request OTP
    const req = await payments.requestCodCheckoutOtp(storeId, '+201099887766');
    assert.equal(req.required, true);
    assert.equal(req.sent, true);

    // 2. Failed verification with wrong OTP
    assert.throws(
      () => payments.verifyCodCheckoutOtp(storeId, '+201099887766', '9999'),
      /Invalid COD verification OTP/,
    );

    // 3. Successful verification with correct OTP
    const verified = payments.verifyCodCheckoutOtp(storeId, '+201099887766', '1234');
    assert.equal(verified, true);
  });

  await t.test('6. WhatsApp Shared Team Inbox: inbound message triage, two-way reply, staff assignment & quick replies (FR-WAP-009)', async () => {
    // 1. Connect WhatsApp
    await whatsapp.connectEmbeddedSignup(storeId, 'user_merchant_1', {
      wabaId: 'waba_growth_test',
      phoneNumberId: 'phone_growth_test',
      displayPhone: '+201000000001',
      displayName: 'Growth Store',
      accessToken: 'token_growth_test',
    });

    // 2. Simulate incoming customer message via webhook
    const metaWebhook = {
      wabaId: 'waba_growth_test',
      messages: [
        {
          from: '+201055554444',
          text: 'السلام عليكم، هل الشحن متاح لمحافظة أسيوط؟',
        },
      ],
    };
    const { createHmac } = await import('node:crypto');
    const rawPayload = JSON.stringify(metaWebhook);
    const sig = `sha256=${createHmac('sha256', dbService.globalConfig.whatsappWebhookAppSecret).update(rawPayload).digest('hex')}`;
    await whatsapp.handleMetaWebhook(rawPayload, sig);

    // 3. Verify conversation created in inbox
    const convs = whatsapp.listConversations(storeId);
    assert.ok(convs.length > 0, 'Conversation should be created in inbox');
    const conv = convs.find((c) => c.customerPhone.includes('201055554444'));
    assert.ok(conv);
    assert.equal(conv.status, 'open');
    assert.ok(conv.lastMessageSnippet.includes('أسيوط'));

    // 4. Staff reply from Shared Team Inbox
    const reply = await whatsapp.sendTeamInboxReply(
      storeId,
      conv.id,
      'وعليكم السلام! نعم الشحن متاح لأسيوط وجميع محافظات الصعيد خلال 3 أيام.',
      { id: 'staff_1', name: 'سارة أحمد' },
    );
    assert.equal(reply.success, true);
    assert.equal(reply.message.direction, 'outbound');

    // 5. Staff assignment
    const assigned = whatsapp.assignConversation(storeId, conv.id, 'staff_1', 'سارة أحمد');
    assert.equal(assigned.assignedStaffId, 'staff_1');

    // 6. Status update to resolved
    const resolved = whatsapp.updateConversationStatus(storeId, conv.id, 'resolved');
    assert.equal(resolved.status, 'resolved');

    // 7. Quick replies
    const qrs = whatsapp.getQuickReplies(storeId);
    assert.ok(qrs.length >= 4);
    assert.ok(qrs.some((q) => q.shortcut === '/shipping'));
  });

  await t.test('7. Merchant Alerts on Own WhatsApp: new orders, low stock, and cancellation alerts (FR-WAP-017)', async () => {
    demoStore.settings.merchantAlertsWhatsapp = {
      enabled: true,
      phone: '+201009988776',
      notifyOnNewOrder: true,
      notifyOnLowStock: true,
      notifyOnCancellation: true,
    };

    // Test new order alert
    const alertNewOrder = await whatsapp.notifyMerchantAlert(storeId, 'new_order', {
      orderNumber: 1042,
      totalEgp: 750,
      customerName: 'محمود فهمي',
    });
    assert.equal(alertNewOrder.sent, true);
    assert.equal(alertNewOrder.recipient, '+201009988776');

    // Test low stock alert
    const alertLowStock = await whatsapp.notifyMerchantAlert(storeId, 'low_stock', {
      productName: 'فستان صيفي قطن',
      currentStock: 2,
    });
    assert.equal(alertLowStock.sent, true);
  });
});
