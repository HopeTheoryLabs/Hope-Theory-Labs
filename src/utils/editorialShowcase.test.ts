import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatSlideCounter,
  getCapabilityProofMeta,
  getWorkLensContent,
  getWorkLensTabs,
  stepDeckSlide,
} from './editorialShowcase';

test('getCapabilityProofMeta returns bilingual proof metadata for all 6 capability slugs', () => {
  const slugs = [
    'forward-deployed-engineering',
    'custom-software',
    'ai-integration',
    'enterprise-systems-data',
    'ai-audit',
    'managed-engineering',
  ];

  for (const slug of slugs) {
    const en = getCapabilityProofMeta(slug, 'en');
    const bn = getCapabilityProofMeta(slug, 'bn');
    assert.ok(en.timeline.length > 4);
    assert.ok(en.deliverable.length > 10);
    assert.ok(bn.timeline.length > 4);
    assert.notEqual(en.proofLabel, bn.proofLabel);
  }
});

test('getWorkLensTabs returns 3 distinct perspectives in English and Bangla', () => {
  const enTabs = getWorkLensTabs('en');
  const bnTabs = getWorkLensTabs('bn');
  assert.deepEqual(
    enTabs.map((t) => t.id),
    ['client', 'architecture', 'impact'],
  );
  assert.deepEqual(
    bnTabs.map((t) => t.id),
    ['client', 'architecture', 'impact'],
  );
  assert.equal(enTabs[0].label, 'Client View');
  assert.notEqual(bnTabs[0].label, enTabs[0].label);
});

test('getWorkLensContent switches content cleanly across lenses and slugs', () => {
  const client = getWorkLensContent('shonchoy', 'client', 'en');
  const arch = getWorkLensContent('shonchoy', 'architecture', 'en');
  const impact = getWorkLensContent('shonchoy', 'impact', 'en');

  assert.notEqual(client.headline, arch.headline);
  assert.notEqual(arch.headline, impact.headline);
  assert.equal(client.points.length, 3);
  assert.equal(arch.points.length, 3);

  const fallback = getWorkLensContent('unknown-slug', 'architecture', 'bn');
  assert.ok(fallback.headline.length > 0);
  assert.ok(fallback.specValue.length > 0);
});

test('stepDeckSlide wraps forward and backward deterministically', () => {
  assert.equal(stepDeckSlide(0, 1, 3), 1);
  assert.equal(stepDeckSlide(2, 1, 3), 0);
  assert.equal(stepDeckSlide(0, -1, 3), 2);
  assert.equal(stepDeckSlide(1, -4, 3), 0);
  assert.equal(stepDeckSlide(0, 1, 0), 0);
});

test('formatSlideCounter zero-pads indices safely', () => {
  assert.equal(formatSlideCounter(0, 3), '01 / 03');
  assert.equal(formatSlideCounter(2, 3), '03 / 03');
  assert.equal(formatSlideCounter(9, 3), '03 / 03');
  assert.equal(formatSlideCounter(-2, 3), '01 / 03');
});
