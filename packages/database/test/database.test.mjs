import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MatjaryDatabase,
  TenantIsolationError,
  InsufficientStockError,
  KmsEnvelopeVault,
} from '../dist/index.js';

test('KmsEnvelopeVault encrypts and decrypts merchant credentials with AES-256-GCM envelope DEK', () => {
  const vault = new KmsEnvelopeVault('test-master-kek-secret-key-matjary');
  const record = vault.encrypt('store-1', 'paymob', {
    apiKey: 'paymob_live_secret_123456',
    integrationId: '449812',
    hmacSecret: 'hmac_top_secret',
  });
  assert.ok(!record.ciphertext.includes('paymob_live_secret_123456'));
  const decrypted = vault.decrypt(record);
  assert.equal(decrypted.apiKey, 'paymob_live_secret_123456');
  assert.equal(decrypted.integrationId, '449812');
});

test('MatjaryDatabase enforces strict RLS tenant isolation across stores', () => {
  const db = new MatjaryDatabase(true);
  const storeAId = '00000000-0000-4000-8000-000000000101';
  const storeBId = '00000000-0000-4000-8000-000000000999';
  const prodA = db.products.get('00000000-0000-4000-8000-000000000301');
  assert.ok(prodA);

  // Store A can access its own product
  assert.equal(db.assertTenant(storeAId, prodA).id, prodA.id);

  // Store B is blocked by TenantIsolationError
  assert.throws(() => db.assertTenant(storeBId, prodA), TenantIsolationError);
  assert.throws(() => db.assertTenant(undefined, prodA), TenantIsolationError);
  assert.equal(db.filterByTenant(storeBId, db.products.values()).length, 0);
});

test('Atomic stock reservation prevents overselling', () => {
  const db = new MatjaryDatabase(true);
  const storeAId = '00000000-0000-4000-8000-000000000101';
  const variantId = '00000000-0000-4000-8000-000000000401'; // seeded with 25 units

  db.reserveStockAtomic(storeAId, [{ variantId, quantity: 20 }], 'ord-1');
  assert.equal(db.variants.get(variantId).stockQty, 5);

  // Requesting 10 when only 5 remain throws InsufficientStockError and leaves stock at 5
  assert.throws(
    () => db.reserveStockAtomic(storeAId, [{ variantId, quantity: 10 }], 'ord-2'),
    InsufficientStockError,
  );
  assert.equal(db.variants.get(variantId).stockQty, 5);

  // Restoring cancelled order restores stock to 25
  db.restoreStockAtomic(storeAId, [{ variantId, quantity: 20 }], 'order_cancelled', 'ord-1');
  assert.equal(db.variants.get(variantId).stockQty, 25);
});

test('MatjaryDatabase serializeSnapshot and hydrateSnapshot preserve multi-tenant state across restarts', () => {
  const sourceDb = new MatjaryDatabase(true);
  sourceDb.isPublicSignupEnabled = true;
  sourceDb.stores.set('store-persist-1', {
    id: 'store-persist-1',
    name: 'متجر النيل',
    subdomain: 'nile-store',
    status: 'active',
    category: 'fashion',
    defaultLanguage: 'ar',
    enabledLanguages: ['ar', 'en'],
    currency: 'EGP',
    timezone: 'Africa/Cairo',
    whatsappNumber: '+201099887766',
    maintenanceMode: false,
    nextOrderNumber: 1050,
    settings: sourceDb.stores.values().next().value.settings,
    checklist: {
      firstProductAdded: true,
      shippingConfigured: true,
      paymentConfigured: true,
      themeCustomized: true,
      whatsappConnected: true,
      storeLaunched: true,
    },
    createdAt: new Date().toISOString(),
  });

  const snapshotJson = JSON.stringify(sourceDb.serializeSnapshot());
  const restoredDb = new MatjaryDatabase(false);
  assert.equal(restoredDb.stores.size, 0);

  restoredDb.hydrateSnapshot(JSON.parse(snapshotJson));
  assert.equal(restoredDb.isPublicSignupEnabled, true);
  assert.equal(restoredDb.stores.get('store-persist-1')?.subdomain, 'nile-store');
  assert.equal(restoredDb.stores.get('store-persist-1')?.nextOrderNumber, 1050);
});


