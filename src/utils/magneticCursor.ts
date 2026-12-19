export type MagneticTargetKind = 'cta' | 'button' | 'link' | 'icon';
export type CursorVisualState = 'idle' | MagneticTargetKind | 'pressed' | 'input';
export type CursorSurfaceTone = 'dark' | 'paper';

export interface MagneticElementLike {
  closest: (selector: string) => MagneticElementLike | null;
  matches?: (selector: string) => boolean;
  getAttribute?: (name: string) => string | null;
  hasAttribute?: (name: string) => boolean;
  disabled?: boolean;
  tagName?: string;
}

export interface MagneticResolution {
  element: MagneticElementLike;
  kind: MagneticTargetKind;
  pullEnabled: boolean;
}

export interface MagneticPullInput {
  pointerX: number;
  pointerY: number;
  rect: { left: number; top: number; width: number; height: number };
  kind: MagneticTargetKind;
  pullEnabled?: boolean;
}

export interface MagneticPullResult {
  tx: number;
  ty: number;
  scale: number;
}

export interface CursorSpringInput {
  currentX: number;
  currentY: number;
  targetX: number;
  targetY: number;
  dtMs: number;
  speed?: number;
}

export interface CursorRingMetrics {
  sizePx: number;
  dotScale: number;
  ringOpacity: number;
  fillAlpha: number;
  borderAlpha: number;
}

export const MAGNETIC_IGNORE_SELECTOR = [
  '[data-magnetic="off"]',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
].join(', ');

export const MAGNETIC_NO_PULL_SELECTOR = [
  '[data-magnetic="ring-only"]',
  '.cap-drawer-row',
  '.faq-trigger',
  '.cmd-item',
  '.skip-link',
].join(', ');

export const MAGNETIC_CTA_SELECTOR = [
  '.cta',
  '.primary-cta',
  '.nav-contact',
  '.sandbox-approve-btn',
  '.shonchoy-record-btn',
  '.game-preview-cta',
  '.newsletter-submit-btn',
  '.blog-save-btn',
  '.scope-carry-btn',
].join(', ');

export const MAGNETIC_ICON_SELECTOR = [
  '.floating-whatsapp',
  '.asst-b',
  '.artifact-step-btn',
  '.artifact-deck-dot',
  '.nav-menu-btn',
  '.wa-popup-close',
  '.cmd-close-btn',
].join(', ');

export const MAGNETIC_INTERACTIVE_SELECTOR = [
  MAGNETIC_CTA_SELECTOR,
  MAGNETIC_ICON_SELECTOR,
  'a[href]',
  'button',
  '[role="tab"]',
  '[role="button"]',
].join(', ');

const PULL_PROFILE: Record<
  MagneticTargetKind,
  { strengthX: number; strengthY: number; maxX: number; maxY: number; scale: number }
> = {
  cta: { strengthX: 0.16, strengthY: 0.22, maxX: 7, maxY: 4.5, scale: 1.03 },
  icon: { strengthX: 0.22, strengthY: 0.22, maxX: 6.5, maxY: 6.5, scale: 1.06 },
  button: { strengthX: 0.13, strengthY: 0.18, maxX: 5, maxY: 3.5, scale: 1.022 },
  link: { strengthX: 0.11, strengthY: 0.16, maxX: 4, maxY: 2.5, scale: 1.018 },
};

function isElementDisabled(el: MagneticElementLike): boolean {
  if (el.disabled) return true;
  if (el.hasAttribute?.('disabled')) return true;
  if (el.getAttribute?.('aria-disabled') === 'true') return true;
  return false;
}

export function isTextInputTarget(target: MagneticElementLike | null): boolean {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(target.closest(MAGNETIC_IGNORE_SELECTOR));
}

export function resolveMagneticTarget(
  target: MagneticElementLike | null,
): MagneticResolution | null {
  if (!target || typeof target.closest !== 'function') return null;
  if (isTextInputTarget(target)) return null;

  const interactive = target.closest(MAGNETIC_INTERACTIVE_SELECTOR);
  if (!interactive || isElementDisabled(interactive)) return null;

  let kind: MagneticTargetKind = 'button';
  if (interactive.closest(MAGNETIC_CTA_SELECTOR) === interactive || interactive.matches?.(MAGNETIC_CTA_SELECTOR)) {
    kind = 'cta';
  } else if (
    interactive.closest(MAGNETIC_ICON_SELECTOR) === interactive ||
    interactive.matches?.(MAGNETIC_ICON_SELECTOR)
  ) {
    kind = 'icon';
  } else if (interactive.tagName?.toUpperCase() === 'A') {
    kind = 'link';
  }

  const noPull =
    interactive.closest(MAGNETIC_NO_PULL_SELECTOR) === interactive ||
    Boolean(interactive.matches?.(MAGNETIC_NO_PULL_SELECTOR));

  return {
    element: interactive,
    kind,
    pullEnabled: !noPull,
  };
}

export function resolveCursorSurfaceTone(target: MagneticElementLike | null): CursorSurfaceTone {
  if (!target || typeof target.closest !== 'function') return 'dark';
  return target.closest('.home-paper-band') ? 'paper' : 'dark';
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeMagneticPull({
  pointerX,
  pointerY,
  rect,
  kind,
  pullEnabled = true,
}: MagneticPullInput): MagneticPullResult {
  if (!pullEnabled || rect.width <= 0 || rect.height <= 0) {
    return { tx: 0, ty: 0, scale: 1 };
  }

  // Avoid shifting huge full-width card containers or tall layout blocks
  if (rect.width > 420 || rect.height > 120) {
    return { tx: 0, ty: 0, scale: 1 };
  }

  const profile = PULL_PROFILE[kind];
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const dx = pointerX - centerX;
  const dy = pointerY - centerY;

  const tx = clamp(dx * profile.strengthX, -profile.maxX, profile.maxX);
  const ty = clamp(dy * profile.strengthY, -profile.maxY, profile.maxY);

  return {
    tx: Math.round(tx * 100) / 100,
    ty: Math.round(ty * 100) / 100,
    scale: profile.scale,
  };
}

export function stepCursorSpring({
  currentX,
  currentY,
  targetX,
  targetY,
  dtMs,
  speed = 18,
}: CursorSpringInput): { x: number; y: number } {
  const safeDtSec = clamp(dtMs, 0, 64) / 1000;
  const alpha = 1 - Math.exp(-speed * safeDtSec);
  return {
    x: currentX + (targetX - currentX) * alpha,
    y: currentY + (targetY - currentY) * alpha,
  };
}

export function isCursorSettled(
  currentX: number,
  currentY: number,
  targetX: number,
  targetY: number,
  epsilon = 0.08,
): boolean {
  return Math.abs(targetX - currentX) <= epsilon && Math.abs(targetY - currentY) <= epsilon;
}

export function getCursorRingMetrics(state: CursorVisualState): CursorRingMetrics {
  switch (state) {
    case 'cta':
      return { sizePx: 54, dotScale: 0.45, ringOpacity: 0.96, fillAlpha: 0.12, borderAlpha: 0.85 };
    case 'icon':
      return { sizePx: 50, dotScale: 0.35, ringOpacity: 0.94, fillAlpha: 0.11, borderAlpha: 0.82 };
    case 'button':
      return { sizePx: 46, dotScale: 0.55, ringOpacity: 0.9, fillAlpha: 0.09, borderAlpha: 0.72 };
    case 'link':
      return { sizePx: 42, dotScale: 0.6, ringOpacity: 0.88, fillAlpha: 0.07, borderAlpha: 0.68 };
    case 'pressed':
      return { sizePx: 34, dotScale: 1.25, ringOpacity: 1, fillAlpha: 0.16, borderAlpha: 0.95 };
    case 'input':
      return { sizePx: 20, dotScale: 0, ringOpacity: 0.25, fillAlpha: 0, borderAlpha: 0.4 };
    case 'idle':
    default:
      return { sizePx: 28, dotScale: 1, ringOpacity: 0.68, fillAlpha: 0, borderAlpha: 0.46 };
  }
}
