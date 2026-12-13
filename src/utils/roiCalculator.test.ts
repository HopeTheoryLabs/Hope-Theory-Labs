import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANNUAL_FTE_HOURS,
  calculateRoiEstimate,
  getPresetById,
  MAX_RECOVERY_RATE,
  ROI_PRESETS,
  ROI_WORKFLOWS,
  WORKING_WEEKS_PER_YEAR,
} from './roiCalculator';

test('calculateRoiEstimate computes exact Dhaka annual hours, eng/ops split, and BDT savings', () => {
  const softwarePreset = getPresetById('software-team');
  const result = calculateRoiEstimate({
    teamSize: softwarePreset.teamSize,
    weeklyManualHoursPerPerson: softwarePreset.weeklyManualHoursPerPerson,
    hourlyRateBdt: softwarePreset.hourlyRateBdt,
    selectedWorkflows: softwarePreset.workflows,
    adoptionPace: 'standard',
  });

  const expectedAnnualManual = 12 * 10 * WORKING_WEEKS_PER_YEAR;
  assert.equal(result.annualManualHours, expectedAnnualManual);
  assert.equal(result.isCapped, false);
  // 0.24 + 0.22 + 0.16 = 0.62 <= 0.65, * 0.85 = 0.527
  assert.ok(Math.abs(result.effectiveRecoveryRate - 0.62 * 0.85) < 1e-6);
  assert.equal(result.annualHoursSaved, Math.round(expectedAnnualManual * 0.62 * 0.85));
  assert.equal(
    result.annualEngineeringHoursSaved + result.annualOpsHoursSaved,
    result.annualHoursSaved,
  );
  assert.equal(result.engineeringSharePercent + result.opsSharePercent, 100);
  assert.equal(result.annualSavingsBdt, result.annualHoursSaved * 1200);
  assert.equal(result.fteEquivalent, Number((result.annualHoursSaved / ANNUAL_FTE_HOURS).toFixed(1)));
  assert.equal(result.contributions.length, 3);
  assert.ok(result.whatsappHref.startsWith('https://wa.me/8801718463471?text='));
});

test('calculateRoiEstimate caps total recovery rate conservatively when all workflows are enabled', () => {
  const allIds = ROI_WORKFLOWS.map((w) => w.id);
  const full = calculateRoiEstimate({
    teamSize: 20,
    weeklyManualHoursPerPerson: 15,
    hourlyRateBdt: 1000,
    selectedWorkflows: allIds,
    adoptionPace: 'full',
  });
  const conservative = calculateRoiEstimate({
    teamSize: 20,
    weeklyManualHoursPerPerson: 15,
    hourlyRateBdt: 1000,
    selectedWorkflows: allIds,
    adoptionPace: 'conservative',
  });

  assert.equal(full.isCapped, true);
  assert.equal(full.effectiveRecoveryRate, MAX_RECOVERY_RATE);
  assert.ok(conservative.annualHoursSaved < full.annualHoursSaved);
  assert.equal(
    conservative.annualHoursSaved,
    Math.round(conservative.annualManualHours * MAX_RECOVERY_RATE * 0.7),
  );
});

test('calculateRoiEstimate handles zero selected workflows and clamps out-of-range inputs safely', () => {
  const empty = calculateRoiEstimate(
    {
      teamSize: 500,
      weeklyManualHoursPerPerson: -5,
      hourlyRateBdt: 50,
      selectedWorkflows: [],
      adoptionPace: 'standard',
    },
    'bn',
  );

  assert.equal(empty.annualManualHours, 120 * 2 * WORKING_WEEKS_PER_YEAR);
  assert.equal(empty.annualHoursSaved, 0);
  assert.equal(empty.annualSavingsBdt, 0);
  assert.equal(empty.fteEquivalent, 0);
  assert.equal(empty.contributions.length, 0);
  assert.ok(decodeURIComponent(empty.whatsappHref).includes('120'));
});

test('all ROI presets and workflows include bilingual English and Bangla copy', () => {
  assert.equal(ROI_PRESETS.length, 4);
  assert.equal(ROI_WORKFLOWS.length, 5);
  for (const preset of ROI_PRESETS) {
    assert.ok(preset.en.label.length > 3);
    assert.ok(preset.bn.label.length > 3);
    assert.ok(preset.workflows.length >= 2);
  }
  for (const wf of ROI_WORKFLOWS) {
    assert.ok(wf.en.label.length > 3 && wf.en.detail.length > 10);
    assert.ok(wf.bn.label.length > 3 && wf.bn.detail.length > 10);
  }
});
