import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { ProviderAdapterRegistry } from '../dist/index.js';

test('Paymob adapter creates 3DS/Wallet/Fawry intents and verifies HMAC-SHA512 webhooks', async () => {
  const registry = new ProviderAdapterRegistry();
  const paymob = registry.getPaymentGateway('paymob');

  assert.equal(await paymob.validateCredentials('paymob_valid_key_123', '88412'), true);
  assert.equal(await paymob.validateCredentials('short', 'abc'), false);

  const cardIntent = await paymob.createPaymentIntent({
    storeId: 'store-1',
    orderId: 'order-1',
    amountPiasters: 50000,
    currency: 'EGP',
    method: 'card',
    customerName: 'سارة أحمد',
    customerPhone: '+201012345678',
    redirectUrl: 'https://anaka.matjary.com/checkout/complete',
  });
  assert.equal(cardIntent.threeDSecureRequired, true);
  assert.ok(cardIntent.iframeUrl.includes('paymob.com'));

  const payload = JSON.stringify({ obj: { id: 991, success: true, amount_cents: 50000 } });
  const secret = 'paymob_hmac_secret_test';
  const sig = createHmac('sha512', secret).update(payload).digest('hex');
  assert.equal(paymob.verifyWebhookSignature(payload, sig, secret), true);
  assert.equal(paymob.verifyWebhookSignature(payload, 'bad_signature', secret), false);
});

test('SMS adapter automatically fails over to secondary global provider during telco outage', async () => {
  const registry = new ProviderAdapterRegistry();
  const primary = await registry.sms.sendMessage({
    storeId: 'store-1',
    recipientPhone: '+201012345678',
    messageText: 'OTP: 4821',
  });
  assert.equal(primary.providerUsed, 'vodafone_eg_sender_MATJARY');

  registry.sms.setPrimaryOutage(true);
  const fallback = await registry.sms.sendMessage({
    storeId: 'store-1',
    recipientPhone: '+201012345678',
    messageText: 'OTP: 4821',
  });
  assert.equal(fallback.providerUsed, 'global_sms_fallback');
});

test('S3 Media pipeline enforces MIME allowlist, 10MB limit, and blocks EICAR malware', () => {
  const registry = new ProviderAdapterRegistry();
  const upload = registry.media.createPresignedUpload({
    storeId: 'store-1',
    filename: 'shirt.jpg',
    mimeType: 'image/jpeg',
    sizeBytes: 420_000,
  });
  assert.ok(upload.cdnWebpUrl.startsWith('https://media-cdn.matjary.com/'));

  assert.throws(() =>
    registry.media.createPresignedUpload({
      storeId: 'store-1',
      filename: 'payload.exe',
      mimeType: 'application/x-msdownload',
      sizeBytes: 1024,
    }),
  );

  assert.throws(() =>
    registry.media.createPresignedUpload({
      storeId: 'store-1',
      filename: 'infected.png',
      mimeType: 'image/png',
      sizeBytes: 2048,
      sampleContent: 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*',
    }),
  );
});

test('Multi-courier adapters (Bosta, Mylerz, Aramex, J&T) generate valid AWBs and support pickup requests', async () => {
  const registry = new ProviderAdapterRegistry();

  const carriers = ['bosta', 'mylerz', 'aramex', 'jtexpress'];
  for (const carrier of carriers) {
    const courier = registry.getCourier(carrier);
    assert.equal(courier.carrierName, carrier);
    assert.equal(await courier.validateApiKey('carrier_secret_key_123'), true);

    const shipment = await courier.createShipment({
      storeId: 'store-test',
      orderNumber: '1001',
      recipientName: 'محمود حسن',
      recipientPhone: '+201011112222',
      governorateCode: 'CAI',
      city: 'Cairo',
      streetAddress: '15 Tahrir St',
      codAmountPiasters: 25000,
    });

    assert.ok(shipment.awbNumber.length > 5);
    assert.ok(shipment.labelPdfUrl.startsWith('https://'));
    assert.ok(shipment.trackingUrl.startsWith('https://'));

    const pickup = await courier.createPickupRequest({
      storeId: 'store-test',
      carrier,
      pickupDate: '2026-11-04',
      timeWindow: 'morning',
      packageCount: 5,
      warehouseAddress: {
        governorateCode: 'CAI',
        city: 'Cairo',
        streetAddress: '10 Nasr City',
        contactPhone: '+201000000000',
      },
    });

    assert.ok(pickup.pickupId.startsWith('PKP-'));
    assert.equal(pickup.carrierName, carrier);
    assert.equal(pickup.status, 'confirmed');
  }
});

test('Paymob official 20-field lexicographical HMAC-SHA512 and ETA sandbox fallback work without live keys', async () => {
  const registry = new ProviderAdapterRegistry();
  const paymob = registry.getPaymentGateway('paymob');
  const hmacSecret = 'paymob_accept_official_secret';

  const txObj = {
    amount_cents: 69900,
    created_at: '2026-11-07T12:00:00.000000',
    currency: 'EGP',
    error_occured: false,
    has_parent_transaction: false,
    id: 5519201,
    integration_id: 448120,
    is_3d_secure: true,
    is_auth: false,
    is_capture: false,
    is_refunded: false,
    is_standalone_payment: true,
    is_voided: false,
    order: { id: 881920, merchant_order_id: 'sub_growth_1' },
    owner: 19201,
    pending: false,
    source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
    success: true,
  };

  const concatenated = [
    txObj.amount_cents,
    txObj.created_at,
    txObj.currency,
    txObj.error_occured,
    txObj.has_parent_transaction,
    txObj.id,
    txObj.integration_id,
    txObj.is_3d_secure,
    txObj.is_auth,
    txObj.is_capture,
    txObj.is_refunded,
    txObj.is_standalone_payment,
    txObj.is_voided,
    txObj.order.id,
    txObj.owner,
    txObj.pending,
    txObj.source_data.pan,
    txObj.source_data.sub_type,
    txObj.source_data.type,
    txObj.success,
  ].join('');

  const expectedHmac = createHmac('sha512', hmacSecret).update(concatenated).digest('hex');
  const rawWebhook = JSON.stringify({ type: 'TRANSACTION', obj: txObj });

  assert.equal(paymob.verifyWebhookSignature(rawWebhook, expectedHmac, hmacSecret), true);
  assert.equal(paymob.verifyWebhookSignature(rawWebhook, '00'.repeat(64), hmacSecret), false);

  // Verify ETA E-Invoicing operates cleanly in sandbox mode when ETA_CLIENT_ID is skipped
  const etaDoc = registry.eta.buildInvoicePayload({
    issuerTaxId: '714892305',
    issuerName: 'Matjary SaaS LLC',
    receiverType: 'B',
    receiverId: '311223344',
    receiverName: 'Anaka Store',
    items: [
      {
        itemCode: 'EG-MATJARY-GROWTH',
        itemCodeType: 'EGS',
        description: 'Matjary Growth Plan (Monthly)',
        quantity: 1,
        unitPricePiasters: 61316,
        vatPiasters: 8584,
      },
    ],
    totalAmountPiasters: 69900,
    totalVatPiasters: 8584,
    internalId: 'INV-2026-0001',
  });
  const etaRes = await registry.eta.submitInvoiceLive(etaDoc);
  assert.equal(etaRes.status, 'valid');
  assert.ok(typeof etaRes.submissionUuid === 'string' && etaRes.submissionUuid.length > 5);
});


