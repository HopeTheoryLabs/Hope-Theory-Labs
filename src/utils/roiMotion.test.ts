import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeKpiFillRatios,
  computeWorkflowBarScale,
  getChartSpringTransition,
  getMetricCardTransition,
  getStaggerDelaySec,
} from './roiMotion';

test('getStaggerDelaySec increases linearly by index and respects maxDelaySec cap', () => {
  assert.equal(getStaggerDelaySec(0, 0.065, 0, 0.36), 0);
  assert.equal(getStaggerDelaySec(1, 0.065, 0, 0.36), 0.065);
  assert.equal(getStaggerDelaySec(2, 0.065, 0.04, 0.36), 0.17);
  assert.equal(getStaggerDelaySec(10, 0.065, 0, 0.36), 0.36);
  assert.equal(getStaggerDelaySec(-2, 0.065, 0, 0.36), 0);
});

test('getChartSpringTransition and getMetricCardTransition return spring physics or instant reduced motion', () => {
  const bar0 = getChartSpringTransition(0, false);
  const bar2 = getChartSpringTransition(2, false);
  assert.equal(bar0.type, 'spring');
  assert.equal(bar2.type, 'spring');
  assert.ok((bar2.delay ?? 0) > (bar0.delay ?? 0));

  assert.deepEqual(getChartSpringTransition(2, true), { duration: 0 });
  assert.deepEqual(getMetricCardTransition(1, true), { duration: 0 });

  const card1 = getMetricCardTransition(1, false);
  assert.equal(card1.type, 'spring');
  assert.ok((card1.delay ?? 0) > 0);
});

test('computeWorkflowBarScale clamps invalid, zero, tiny, and oversized shares cleanly', () => {
  assert.equal(computeWorkflowBarScale(0), 0);
  assert.equal(computeWorkflowBarScale(-15), 0);
  assert.equal(computeWorkflowBarScale(Number.NaN), 0);
  assert.equal(computeWorkflowBarScale(2), 0.04);
  assert.equal(computeWorkflowBarScale(38), 0.38);
  assert.equal(computeWorkflowBarScale(130), 1);
});

test('computeKpiFillRatios normalizes KPI bar ratios with clean zero and upper bounds', () => {
  const zero = computeKpiFillRatios({
    monthlyHoursSaved: 0,
    fteEquivalent: 0,
    annualManualHours: 0,
  });
  assert.deepEqual(zero, { monthlyHours: 0, fteCapacity: 0, manualBaseline: 0 });

  const typical = computeKpiFillRatios({
    monthlyHoursSaved: 264,
    fteEquivalent: 1.6,
    annualManualHours: 6000,
  });
  assert.ok(typical.monthlyHours > 0.3 && typical.monthlyHours < 0.4);
  assert.ok(typical.fteCapacity > 0.3 && typical.fteCapacity < 0.4);
  assert.equal(typical.manualBaseline, 0.25);

  const high = computeKpiFillRatios({
    monthlyHoursSaved: 2000,
    fteEquivalent: 12,
    annualManualHours: 90000,
  });
  assert.deepEqual(high, { monthlyHours: 1, fteCapacity: 1, manualBaseline: 1 });
});
