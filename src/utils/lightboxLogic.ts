export const LIGHTBOX_MIN_ZOOM = 1;
export const LIGHTBOX_MAX_ZOOM = 2.25;
export const LIGHTBOX_ZOOM_STEP = 0.25;

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return LIGHTBOX_MIN_ZOOM;
  const clamped = Math.min(LIGHTBOX_MAX_ZOOM, Math.max(LIGHTBOX_MIN_ZOOM, zoom));
  return Math.round(clamped * 100) / 100;
}

export function getNextZoom(
  current: number,
  direction: 'in' | 'out' | 'reset',
): number {
  if (direction === 'reset') return LIGHTBOX_MIN_ZOOM;
  const delta = direction === 'in' ? LIGHTBOX_ZOOM_STEP : -LIGHTBOX_ZOOM_STEP;
  return clampZoom(current + delta);
}

export function stepLightboxIndex(
  current: number,
  delta: number,
  total: number,
): number {
  if (total <= 0) return 0;
  const normalized = ((current + delta) % total + total) % total;
  return normalized;
}
