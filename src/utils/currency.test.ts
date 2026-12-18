import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INDICATIVE_BDT_PER_USD,
  convertBdtTextToDisplay,
  convertBdtToUsd,
  formatMoney,
  formatMoneyRange,
  formatUsd,
} from './currency';

test('convertBdtToUsd converts cleanly with configurable rounding', () => {
  assert.equal(INDICATIVE_BDT_PER_USD, 120);
  assert.equal(convertBdtToUsd(120000, 50), 1000);
  assert.equal(convertBdtToUsd(25000, 10), 210);
  assert.equal(convertBdtToUsd(1200, 1), 10);
  assert.equal(convertBdtToUsd(-500, 10), 0);
  assert.equal(convertBdtToUsd(Number.NaN, 10), 0);
});

test('formatMoney and formatMoneyRange preserve exact BDT and render clean USD', () => {
  assert.equal(formatUsd(1450), '$1,450');
  assert.equal(formatMoney(25000, 'BDT'), '৳25,000');
  assert.equal(formatMoney(25000, 'USD', { roundUsdTo: 10 }), '$210');
  assert.equal(formatMoneyRange(120000, 180000, 'BDT'), '৳120,000 – ৳180,000');
  assert.equal(formatMoneyRange(120000, 180000, 'USD'), '$1,000 – $1,500');
});

test('convertBdtTextToDisplay leaves BDT unchanged and converts embedded taka figures to USD', () => {
  assert.equal(convertBdtTextToDisplay('৳25,000', 'BDT'), '৳25,000');
  assert.equal(convertBdtTextToDisplay('৳25,000', 'USD'), '$210');
  assert.equal(convertBdtTextToDisplay('৳10,000', 'USD'), '$80');
  assert.equal(convertBdtTextToDisplay('Scoped per project', 'USD'), 'Scoped per project');
});
