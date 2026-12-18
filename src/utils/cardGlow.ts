import type { PointerEvent } from 'react';

/**
 * Updates CSS custom properties (--mx, --my) for subtle pointer-following
 * border & surface illumination on interactive service and case study cards.
 * Respects prefers-reduced-motion and skips non-mouse touch pointers.
 */
export function handleCardGlowMove(event: PointerEvent<HTMLElement>): void {
  if (event.pointerType === 'touch') return;
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
  const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
  el.style.setProperty('--mx', `${x.toFixed(1)}%`);
  el.style.setProperty('--my', `${y.toFixed(1)}%`);
}

export function handleCardGlowLeave(event: PointerEvent<HTMLElement>): void {
  const el = event.currentTarget;
  el.style.removeProperty('--mx');
  el.style.removeProperty('--my');
}
