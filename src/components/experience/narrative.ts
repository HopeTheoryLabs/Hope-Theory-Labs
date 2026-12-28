export const PROGRESS_ANCHORS = [
  'top',
  'method',
  'shift',
  'flow',
  'how',
  'studio-overview',
] as const;

export const PROGRESS_AT_ANCHOR = [0, 0.2, 0.4, 0.56, 0.76, 0.96] as const;

export function smoothstep(x: number, edge0: number, edge1: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function stageProgress(scrollY: number, tops: number[]): number {
  if (tops.length < 2) return 0;
  const last = tops.length - 1;
  if (scrollY <= tops[0]) return PROGRESS_AT_ANCHOR[0];
  if (scrollY >= tops[last]) return PROGRESS_AT_ANCHOR[last];
  for (let k = 1; k < tops.length; k++) {
    if (scrollY <= tops[k] || k === last) {
      const span = Math.max(1, tops[k] - tops[k - 1]);
      const f = Math.min(1, Math.max(0, (scrollY - tops[k - 1]) / span));
      return PROGRESS_AT_ANCHOR[k - 1] + (PROGRESS_AT_ANCHOR[k] - PROGRESS_AT_ANCHOR[k - 1]) * f;
    }
  }
  return 1;
}

export function flowMix(pp: number) {
  return smoothstep(pp, 0.46, 0.54) * (1 - smoothstep(pp, 0.62, 0.70));
}

export function sceneDim(pp: number, intro: number) {
  const uF = flowMix(pp);
  return (1 - 0.55 * uF) * (1 - 0.86 * smoothstep(pp, 0.76, 0.90)) * smoothstep(intro, 0, 0.6);
}

export function ambientScrollProgress(
  scrollY: number,
  scrollHeight: number,
  viewportHeight: number,
): number {
  const maxScroll = Math.max(0, scrollHeight - viewportHeight);
  if (maxScroll <= 0 || !Number.isFinite(scrollY)) return 0.16;
  const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
  return 0.16 + ratio * 0.2;
}

export function hudIndex(up: number) {
  if (up < 0.5) return 0;
  if (up < 1.5) return 1;
  return 2;
}

export const HUD_NAMES = ['Scattered', 'Structured', 'Alive'] as const;
