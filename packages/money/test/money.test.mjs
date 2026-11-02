import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Money,
  egpToPiasters,
  piastersToEgp,
  formatEgp,
  calculateVatPiasters,
  calculateDiscountPiasters,
  calculateProratedUpgradePiasters,
} from '../dist/index.js';

test('Money stores integer piasters and rejects floats', () => {
  assert.throws(() => new Money(12.5), TypeError);
  const m = Money.fromEGP(250.5);
  assert.equal(m.piasters, 25050);
  assert.equal(m.toEGP(), 250.5);
  assert.equal(egpToPiasters(299), 29900);
  assert.equal(piastersToEgp(69900), 699);
});

test('Money arithmetic and locale formatting (AR & EN)', () => {
  const a = Money.fromPiasters(45000);
  const b = Money.fromPiasters(5000);
  assert.equal(a.add(b).piasters, 50000);
  assert.equal(a.subtract(b).piasters, 40000);
  assert.equal(formatEgp(125000, 'en'), 'EGP 1,250.00');
  assert.ok(formatEgp(125000, 'ar').includes('ج.م'));
});

test('14% Egyptian VAT calculation (inclusive and exclusive)', () => {
  const inc = calculateVatPiasters(11400, 14, true);
  assert.equal(inc.netAmountPiasters, 10000);
  assert.equal(inc.vatPiasters, 1400);
  assert.equal(inc.grossAmountPiasters, 11400);

  const exc = calculateVatPiasters(10000, 14, false);
  assert.equal(exc.netAmountPiasters, 10000);
  assert.equal(exc.vatPiasters, 1400);
  assert.equal(exc.grossAmountPiasters, 11400);
});

test('Discount codes and subscription proration calculations', () => {
  const pct = calculateDiscountPiasters(100000, 5000, 'percentage', 15);
  assert.equal(pct.itemDiscountPiasters, 15000);
  assert.equal(pct.shippingDiscountPiasters, 0);

  const freeShip = calculateDiscountPiasters(100000, 5000, 'free_shipping', 0);
  assert.equal(freeShip.shippingDiscountPiasters, 5000);

  // Starter (299 EGP) -> Growth (699 EGP) with 15/30 days left = 200 EGP (20,000 piasters)
  const prorated = calculateProratedUpgradePiasters(29900, 69900, 15, 30);
  assert.equal(prorated, 20000);
});

