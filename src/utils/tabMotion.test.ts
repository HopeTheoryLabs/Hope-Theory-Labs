import assert from 'node:assert/strict';
import test from 'node:test';
import { getGeometricTabTransition } from './tabMotion';

test('getGeometricTabTransition returns snappy spring config when motion is allowed', () => {
  const cfg = getGeometricTabTransition(false);
  assert.equal(cfg.type, 'spring');
  assert.ok((cfg.stiffness ?? 0) >= 400);
  assert.ok((cfg.damping ?? 0) >= 32);
  assert.ok((cfg.mass ?? 1) <= 0.7);
});

test('getGeometricTabTransition collapses to instant transition when reduced motion is preferred', () => {
  const cfg = getGeometricTabTransition(true);
  assert.equal(cfg.duration, 0);
  assert.equal(cfg.type, undefined);
});
