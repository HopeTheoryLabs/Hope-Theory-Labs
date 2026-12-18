import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORKFLOW_SCENARIOS,
  buildWorkflowWhatsAppHref,
  getNextWorkflowStage,
  getWorkflowScenario,
} from './workflowSandbox';

test('WORKFLOW_SCENARIOS provides 3 bilingual scenarios with 4 stages and structured fields', () => {
  assert.equal(WORKFLOW_SCENARIOS.length, 3);
  for (const s of WORKFLOW_SCENARIOS) {
    assert.ok(s.tabLabel.en.length > 0 && s.tabLabel.bn.length > 0);
    assert.ok(s.rawInputText.en.length > 0 && s.rawInputText.bn.length > 0);
    assert.equal(s.stages.length, 4);
    assert.ok(s.extractedFields.length >= 4);
    for (const f of s.extractedFields) {
      assert.ok(f.label.en.length > 0 && f.label.bn.length > 0);
      assert.ok(f.value.en.length > 0 && f.value.bn.length > 0);
      assert.ok(f.targetColumn.length > 0);
    }
  }
});

test('getWorkflowScenario resolves valid IDs and falls back safely', () => {
  assert.equal(getWorkflowScenario('whatsapp-order').id, 'whatsapp-order');
  assert.equal(getWorkflowScenario('ops-triage').id, 'ops-triage');
  assert.equal(getWorkflowScenario('unknown' as never).id, 'supplier-po');
});

test('getNextWorkflowStage advances cleanly and clamps at final index', () => {
  assert.equal(getNextWorkflowStage(-1, 4), 0);
  assert.equal(getNextWorkflowStage(0, 4), 1);
  assert.equal(getNextWorkflowStage(2, 4), 3);
  assert.equal(getNextWorkflowStage(3, 4), 3);
  assert.equal(getNextWorkflowStage(99, 4), 3);
});

test('buildWorkflowWhatsAppHref targets approved Hope Theory Labs WhatsApp number in EN and BN', () => {
  const scenario = getWorkflowScenario('supplier-po');
  const enHref = buildWorkflowWhatsAppHref(scenario, 'approved', 'en');
  const bnHref = buildWorkflowWhatsAppHref(scenario, 'pending', 'bn');
  assert.ok(enHref.startsWith('https://wa.me/8801718463471?text='));
  assert.ok(bnHref.startsWith('https://wa.me/8801718463471?text='));
  assert.ok(decodeURIComponent(enHref).includes('Bangla/EN Supplier PO'));
  assert.ok(decodeURIComponent(bnHref).includes('বাংলা/ইংরেজি সাপ্লায়ার পিও'));
});
