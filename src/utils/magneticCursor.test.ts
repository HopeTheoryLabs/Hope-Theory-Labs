import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMagneticPull,
  getCursorRingMetrics,
  isCursorSettled,
  MAGNETIC_CTA_SELECTOR,
  MAGNETIC_ICON_SELECTOR,
  MAGNETIC_INTERACTIVE_SELECTOR,
  MAGNETIC_NO_PULL_SELECTOR,
  resolveCursorSurfaceTone,
  resolveMagneticTarget,
  stepCursorSpring,
  type MagneticElementLike,
} from './magneticCursor';

function makeMockElement(opts: {
  tagName?: string;
  matchedSelectors?: string[];
  disabled?: boolean;
  ariaDisabled?: string;
  inPaperBand?: boolean;
}): MagneticElementLike {
  const matched = new Set(opts.matchedSelectors ?? []);
  const el: MagneticElementLike = {
    tagName: opts.tagName ?? 'BUTTON',
    disabled: opts.disabled,
    matches: (selector: string) => matched.has(selector),
    hasAttribute: (name: string) => (name === 'disabled' ? Boolean(opts.disabled) : false),
    getAttribute: (name: string) => (name === 'aria-disabled' ? opts.ariaDisabled ?? null : null),
    closest: (selector: string) => {
      if (selector === '.home-paper-band') return opts.inPaperBand ? el : null;
      return matched.has(selector) ? el : null;
    },
  };
  return el;
}

test('resolveMagneticTarget classifies CTAs, icons, links, ring-only rows, and skips disabled/inputs', () => {
  const ctaEl = makeMockElement({
    tagName: 'A',
    matchedSelectors: [MAGNETIC_INTERACTIVE_SELECTOR, MAGNETIC_CTA_SELECTOR],
  });
  const ctaRes = resolveMagneticTarget(ctaEl);
  assert.equal(ctaRes?.kind, 'cta');
  assert.equal(ctaRes?.pullEnabled, true);

  const iconEl = makeMockElement({
    tagName: 'BUTTON',
    matchedSelectors: [MAGNETIC_INTERACTIVE_SELECTOR, MAGNETIC_ICON_SELECTOR],
  });
  assert.equal(resolveMagneticTarget(iconEl)?.kind, 'icon');

  const navLinkEl = makeMockElement({
    tagName: 'A',
    matchedSelectors: [MAGNETIC_INTERACTIVE_SELECTOR],
  });
  assert.equal(resolveMagneticTarget(navLinkEl)?.kind, 'link');

  const drawerRowEl = makeMockElement({
    tagName: 'BUTTON',
    matchedSelectors: [MAGNETIC_INTERACTIVE_SELECTOR, MAGNETIC_NO_PULL_SELECTOR],
  });
  const drawerRes = resolveMagneticTarget(drawerRowEl);
  assert.equal(drawerRes?.kind, 'button');
  assert.equal(drawerRes?.pullEnabled, false);

  const disabledEl = makeMockElement({
    tagName: 'BUTTON',
    matchedSelectors: [MAGNETIC_INTERACTIVE_SELECTOR],
    disabled: true,
  });
  assert.equal(resolveMagneticTarget(disabledEl), null);
});

test('computeMagneticPull returns zero at center, clamps at edges, and skips oversized containers', () => {
  const rect = { left: 100, top: 200, width: 160, height: 48 };

  const center = computeMagneticPull({
    pointerX: 180,
    pointerY: 224,
    rect,
    kind: 'cta',
  });
  assert.deepEqual(center, { tx: 0, ty: 0, scale: 1.03 });

  const farEdge = computeMagneticPull({
    pointerX: 260,
    pointerY: 248,
    rect,
    kind: 'cta',
  });
  assert.equal(farEdge.tx, 7);
  assert.equal(farEdge.ty, 4.5);
  assert.equal(farEdge.scale, 1.03);

  const hugeContainer = computeMagneticPull({
    pointerX: 500,
    pointerY: 300,
    rect: { left: 0, top: 0, width: 640, height: 180 },
    kind: 'button',
  });
  assert.deepEqual(hugeContainer, { tx: 0, ty: 0, scale: 1 });

  const ringOnly = computeMagneticPull({
    pointerX: 240,
    pointerY: 230,
    rect,
    kind: 'button',
    pullEnabled: false,
  });
  assert.deepEqual(ringOnly, { tx: 0, ty: 0, scale: 1 });
});

test('stepCursorSpring converges monotonically and isCursorSettled halts idle animation cleanly', () => {
  let x = 0;
  let y = 0;
  for (let i = 0; i < 40; i += 1) {
    const next = stepCursorSpring({
      currentX: x,
      currentY: y,
      targetX: 200,
      targetY: 120,
      dtMs: 16,
    });
    assert.ok(next.x >= x && next.x <= 200);
    assert.ok(next.y >= y && next.y <= 120);
    x = next.x;
    y = next.y;
  }
  assert.equal(isCursorSettled(x, y, 200, 120, 0.2), true);
  assert.equal(isCursorSettled(10, 10, 200, 120), false);
});

test('getCursorRingMetrics expands on interactive hover and resolveCursorSurfaceTone adapts on paper band', () => {
  const idle = getCursorRingMetrics('idle');
  const link = getCursorRingMetrics('link');
  const button = getCursorRingMetrics('button');
  const cta = getCursorRingMetrics('cta');
  const pressed = getCursorRingMetrics('pressed');

  assert.ok(link.sizePx > idle.sizePx);
  assert.ok(button.sizePx > link.sizePx);
  assert.ok(cta.sizePx > button.sizePx);
  assert.ok(pressed.sizePx < cta.sizePx);

  const paperEl = makeMockElement({ inPaperBand: true });
  const darkEl = makeMockElement({ inPaperBand: false });
  assert.equal(resolveCursorSurfaceTone(paperEl), 'paper');
  assert.equal(resolveCursorSurfaceTone(darkEl), 'dark');
});
