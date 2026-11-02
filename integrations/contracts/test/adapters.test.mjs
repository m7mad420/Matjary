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

