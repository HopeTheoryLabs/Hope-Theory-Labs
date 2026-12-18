import test from 'node:test';
import assert from 'node:assert/strict';
import {
  composeContactNeedPrefill,
  countAttachedBriefItems,
  inferContactWorkTypeIndex,
  parseBriefContext,
  serializeBriefContext,
  type VisitorBriefContext,
} from './briefContext';

test('serializeBriefContext and parseBriefContext round-trip safely and reject malformed JSON', () => {
  const ctx: VisitorBriefContext = {
    sandbox: {
      scenarioId: 'garment-po',
      scenarioLabel: 'Garment Buyer PO',
      decision: 'approved',
      summary: 'PO extraction approved',
      capturedAt: 1700000000000,
    },
    roi: {
      presetLabel: 'Garments & Export Merchandising',
      teamSize: 12,
      annualHoursSaved: 2400,
      annualSavingsBdt: 1920000,
      currency: 'BDT',
      workflowsCount: 4,
      summary: '2,400 hrs/yr saved',
      capturedAt: 1700000000001,
    },
  };

  const restored = parseBriefContext(serializeBriefContext(ctx));
  assert.equal(countAttachedBriefItems(restored), 2);
  assert.equal(restored.sandbox?.scenarioId, 'garment-po');
  assert.equal(restored.roi?.teamSize, 12);

  assert.deepEqual(parseBriefContext(null), {});
  assert.deepEqual(parseBriefContext('{broken json'), {});
  assert.deepEqual(parseBriefContext('{"sandbox":{"bad":true}}'), {});
});

test('composeContactNeedPrefill builds concise bilingual brief text within textarea budget', () => {
  const ctx: VisitorBriefContext = {
    scope: {
      trackId: 'internal-ops',
      trackLabel: 'Internal Ops & Billing System',
      modules: ['Bilingual Bangla & English UX', 'Role-Based Admin'],
      totalWeeks: 8,
      minBdt: 275000,
      maxBdt: 430000,
      currency: 'USD',
      summary: 'Scope summary',
      capturedAt: 1,
    },
    roi: {
      presetLabel: 'Software Team',
      teamSize: 8,
      annualHoursSaved: 1500,
      annualSavingsBdt: 1800000,
      currency: 'USD',
      workflowsCount: 3,
      summary: 'ROI summary',
      capturedAt: 2,
    },
    sandbox: {
      scenarioId: 'invoice-challan',
      scenarioLabel: 'Challan & Invoice',
      decision: 'approved',
      summary: 'Approved',
      capturedAt: 3,
    },
  };

  const enText = composeContactNeedPrefill(ctx, 'en');
  assert.ok(enText.length > 20 && enText.length <= 480);
  assert.ok(enText.includes('[Scope]'));
  assert.ok(enText.includes('[AI ROI]'));
  assert.ok(enText.includes('[Sandbox]'));
  assert.ok(enText.includes('$'));

  const bnText = composeContactNeedPrefill(ctx, 'bn');
  assert.ok(bnText.includes('[স্কোপ]'));
  assert.ok(bnText.includes('[AI ROI]'));
  assert.ok(bnText.includes('[স্যান্ডবক্স]'));
});

test('inferContactWorkTypeIndex selects matching service track cleanly', () => {
  assert.equal(inferContactWorkTypeIndex({}, 5), null);
  assert.equal(
    inferContactWorkTypeIndex(
      {
        scope: {
          trackId: 'internal-ops',
          trackLabel: 'Ops',
          modules: [],
          totalWeeks: 6,
          minBdt: 200000,
          maxBdt: 300000,
          currency: 'BDT',
          summary: '',
          capturedAt: 1,
        },
      },
      5,
    ),
    2,
  );
  assert.equal(
    inferContactWorkTypeIndex(
      {
        roi: {
          presetLabel: 'Team',
          teamSize: 5,
          annualHoursSaved: 500,
          annualSavingsBdt: 500000,
          currency: 'BDT',
          workflowsCount: 2,
          summary: '',
          capturedAt: 1,
        },
      },
      5,
    ),
    0,
  );
});
