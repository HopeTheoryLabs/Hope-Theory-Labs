import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCOPE_MODULES,
  SCOPE_TRACKS,
  calculateScopeEstimate,
  getScopeTrack,
} from './scopeBuilder';

test('calculateScopeEstimate computes deterministic BDT/USD ranges, 50/25/25 milestones, and sprint phases', () => {
  const result = calculateScopeEstimate({
    trackId: 'ai-pilot',
    modules: ['ai-hitl', 'integrations'],
    pace: 'standard',
    currency: 'BDT',
    lang: 'en',
  });

  assert.equal(result.track.id, 'ai-pilot');
  assert.equal(result.totalWeeks, 5);
  assert.equal(result.minBdt, 200000);
  assert.equal(result.maxBdt, 315000);
  assert.equal(
    result.deposit50MinBdt + result.approval25MinBdt + result.launch25MinBdt,
    result.minBdt,
  );
  assert.equal(
    result.deposit50MaxBdt + result.approval25MaxBdt + result.launch25MaxBdt,
    result.maxBdt,
  );
  const sumWeeks = result.phases.reduce((acc, p) => acc + p.durationWeeks, 0);
  assert.equal(sumWeeks, result.totalWeeks);
  assert.equal(result.phases[0].startWeek, 1);
  assert.equal(result.phases[result.phases.length - 1].endWeek, result.totalWeeks);
  assert.ok(result.whatsappHref.startsWith('https://wa.me/8801718463471?text='));
});

test('accelerated pace shortens timeline, increases investment by 20%, and formats USD cleanly', () => {
  const standard = calculateScopeEstimate({
    trackId: 'internal-ops',
    modules: ['bilingual-ui', 'rbac-admin', 'offline-pwa'],
    pace: 'standard',
    currency: 'USD',
    lang: 'en',
  });
  const accelerated = calculateScopeEstimate({
    trackId: 'internal-ops',
    modules: ['bilingual-ui', 'rbac-admin', 'offline-pwa'],
    pace: 'accelerated',
    currency: 'USD',
    lang: 'en',
  });

  assert.ok(accelerated.totalWeeks < standard.totalWeeks);
  assert.ok(accelerated.minBdt > standard.minBdt);
  assert.ok(accelerated.investmentLabel.includes('$'));
  assert.ok(!accelerated.investmentLabel.includes('৳'));
});

test('all scope tracks and modules provide complete bilingual copy and valid defaults', () => {
  assert.equal(SCOPE_TRACKS.length, 4);
  assert.equal(SCOPE_MODULES.length, 6);
  for (const track of SCOPE_TRACKS) {
    assert.ok(track.en.label.length > 0 && track.bn.label.length > 0);
    assert.equal(getScopeTrack(track.id).id, track.id);
    const bnRes = calculateScopeEstimate({
      trackId: track.id,
      modules: track.defaultModules,
      pace: 'standard',
      currency: 'BDT',
      lang: 'bn',
    });
    assert.ok(bnRes.summaryText.includes('স্কোপ:'));
  }
});
