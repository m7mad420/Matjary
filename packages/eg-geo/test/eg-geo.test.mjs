import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllGovernorates,
  getGovernorateById,
  normalizeEgyptianPhone,
  isValidEgyptianPhone,
  normalizeArabicText,
  fuzzyArabicMatch,
} from '../dist/index.js';

test('Covers all 27 Egyptian governorates with bilingual names and cities', () => {
  const govs = getAllGovernorates();
  assert.equal(govs.length, 27);
  const cairo = getGovernorateById('eg-cai');
  assert.ok(cairo);
  assert.equal(cairo.nameAr, 'القاهرة');
  assert.ok(cairo.cities.length >= 9);
});

test('Normalizes Egyptian mobile numbers (Western & Eastern Arabic digits) to E.164', () => {
  assert.equal(normalizeEgyptianPhone('01012345678'), '+201012345678');
  assert.equal(normalizeEgyptianPhone('٠١١٩٨٧٦٥٤٣٢'), '+201198765432');
  assert.equal(normalizeEgyptianPhone('+20 122-333-4444'), '+201223334444');
  assert.equal(normalizeEgyptianPhone('00201551112222'), '+201551112222');
  assert.equal(isValidEgyptianPhone('01912345678'), false); // invalid prefix 019
});

test('Arabic normalization and typo-tolerant search matching (FR-STF-003)', () => {
  assert.equal(normalizeArabicText('أَحْمَد إِبْرَاهِيم'), normalizeArabicText('احمد ابراهيم'));
  assert.equal(normalizeArabicText('بلوزة قطنية'), normalizeArabicText('بلوزه قطنيه'));
  // Typo tolerance: "قميس" (with س) matches "قميص كلاسيك قطن مصري" (with ص)
  assert.equal(fuzzyArabicMatch('قميص كلاسيك قطن مصري', 'قميس قطن'), true);
  assert.equal(fuzzyArabicMatch('قميص كلاسيك قطن مصري', 'ثلاجة ذكية'), false);
});

