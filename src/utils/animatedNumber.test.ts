import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAnimatedMetric,
  formatSignedMetricDelta,
  getCountDurationSec,
  getCountSpringConfig,
  getMetricDeltaDirection,
} from './animatedNumber';

test('formatAnimatedMetric formats integers, BDT/USD currency, 1-decimal FTEs, and clamped percents', () => {
  assert.equal(formatAnimatedMetric(3162.4, 'integer'), '3,162');
  assert.equal(formatAnimatedMetric(3794400.49, 'bdt'), '৳3,794,400');
  assert.equal(formatAnimatedMetric(31600.2, 'usd'), '$31,600');
  assert.equal(formatAnimatedMetric(1.56, 'decimal1'), '1.6');
  assert.equal(formatAnimatedMetric(52.4, 'percent'), '52%');
  assert.equal(formatAnimatedMetric(108, 'percent'), '100%');
});

test('formatAnimatedMetric clamps negative and non-finite intermediate values cleanly', () => {
  assert.equal(formatAnimatedMetric(-12.3, 'integer'), '0');
  assert.equal(formatAnimatedMetric(-0.04, 'decimal1'), '0.0');
  assert.equal(formatAnimatedMetric(Number.NaN, 'bdt'), '৳0');
  assert.equal(formatAnimatedMetric(Number.POSITIVE_INFINITY, 'percent'), '0%');
});

test('getCountSpringConfig uses tighter restDelta for 1-decimal metrics than integer counts', () => {
  const intCfg = getCountSpringConfig('integer');
  const decCfg = getCountSpringConfig('decimal1');
  assert.ok(decCfg.restDelta < intCfg.restDelta);
  assert.ok(intCfg.stiffness > 0 && intCfg.damping > 0 && intCfg.mass > 0);
});

test('getCountDurationSec scales smoothly by shift magnitude, scrubbing, and initial reveal', () => {
  assert.equal(getCountDurationSec(3162, 3162), 0);
  assert.equal(getCountDurationSec(Number.NaN, 100), 0);
  assert.equal(getCountDurationSec(0, 3162, { isInitialReveal: true }), 0.85);
  assert.equal(getCountDurationSec(3162, 3400, { isScrubbing: true }), 0.22);

  const smallShift = getCountDurationSec(10, 12);
  const largeShift = getCountDurationSec(3162, 6212);
  assert.ok(smallShift >= 0.44 && smallShift <= 0.74);
  assert.ok(largeShift > smallShift && largeShift <= 0.74);
});

test('formatSignedMetricDelta formats positive and negative shifts cleanly and ignores zero', () => {
  assert.equal(formatSignedMetricDelta(3050, 'integer'), '+3,050');
  assert.equal(formatSignedMetricDelta(-640, 'integer'), '\u2212640');
  assert.equal(formatSignedMetricDelta(3660000, 'bdt'), '+৳3,660,000');
  assert.equal(formatSignedMetricDelta(-12400, 'usd'), '\u2212$12,400');
  assert.equal(formatSignedMetricDelta(1.2, 'decimal1'), '+1.2');
  assert.equal(formatSignedMetricDelta(0, 'integer'), null);
  assert.equal(formatSignedMetricDelta(0.01, 'decimal1'), null);
  assert.equal(formatSignedMetricDelta(Number.NaN, 'bdt'), null);
});

test('getMetricDeltaDirection identifies increase, decrease, and unchanged values', () => {
  assert.equal(getMetricDeltaDirection(3162, 6212), 1);
  assert.equal(getMetricDeltaDirection(6212, 3162), -1);
  assert.equal(getMetricDeltaDirection(3162, 3162), 0);
  assert.equal(getMetricDeltaDirection(Number.NaN, 100), 0);
});
