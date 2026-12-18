import type { Transition } from 'motion/react';
import type { RoiEstimate } from './roiCalculator';

export interface ChartSpringOptions {
  /** Per-item stagger delay in seconds (defaults to 0.065s). */
  staggerSec?: number;
  /** Optional base delay before the first bar begins (defaults to 0s). */
  baseDelaySec?: number;
  /** Upper bound on total stagger delay so long lists stay responsive (defaults to 0.36s). */
  maxDelaySec?: number;
  /** Override spring stiffness (defaults to 220). */
  stiffness?: number;
  /** Override spring damping (defaults to 23). */
  damping?: number;
  /** Override spring mass (defaults to 0.76). */
  mass?: number;
}

export interface KpiFillRatios {
  monthlyHours: number;
  fteCapacity: number;
  manualBaseline: number;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(1, value);
}

/**
 * Computes a bounded stagger delay (in seconds) for sequential chart bars and metric rows.
 */
export function getStaggerDelaySec(
  index: number,
  staggerSec = 0.065,
  baseDelaySec = 0,
  maxDelaySec = 0.36,
): number {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  const safeBase = Number.isFinite(baseDelaySec) ? Math.max(0, baseDelaySec) : 0;
  const safeStagger = Number.isFinite(staggerSec) ? Math.max(0, staggerSec) : 0;
  const safeMax = Number.isFinite(maxDelaySec) ? Math.max(0, maxDelaySec) : 0.36;
  return Number(Math.min(safeMax, safeBase + safeIndex * safeStagger).toFixed(3));
}

/**
 * Returns a smooth, slightly expressive spring physics transition with staggered delay
 * for horizontal ROI chart bars. Collapses immediately under prefers-reduced-motion.
 */
export function getChartSpringTransition(
  index: number,
  prefersReduced: boolean | null | undefined,
  options: ChartSpringOptions = {},
): Transition {
  if (prefersReduced) {
    return { duration: 0 };
  }

  const delay = getStaggerDelaySec(
    index,
    options.staggerSec ?? 0.065,
    options.baseDelaySec ?? 0,
    options.maxDelaySec ?? 0.36,
  );

  return {
    type: 'spring',
    stiffness: options.stiffness ?? 220,
    damping: options.damping ?? 23,
    mass: options.mass ?? 0.76,
    delay,
  };
}

/**
 * Returns a crisp staggered spring transition for metric cards and breakdown rows.
 */
export function getMetricCardTransition(
  index: number,
  prefersReduced: boolean | null | undefined,
  baseDelaySec = 0.04,
): Transition {
  if (prefersReduced) {
    return { duration: 0 };
  }

  return {
    type: 'spring',
    stiffness: 290,
    damping: 26,
    mass: 0.68,
    delay: getStaggerDelaySec(index, 0.06, baseDelaySec, 0.32),
  };
}

/**
 * Maps a workflow share percentage (0..100) into a normalized GPU scaleX ratio (0..1),
 * preserving a visible 4% floor for any positive share so tiny contributors remain legible.
 */
export function computeWorkflowBarScale(sharePercent: number): number {
  if (!Number.isFinite(sharePercent) || sharePercent <= 0) return 0;
  const ratio = clampUnit(sharePercent / 100);
  return Number(Math.max(0.04, ratio).toFixed(4));
}

/**
 * Normalizes the 3 secondary KPI metrics into balanced 0..1 fill ratios for subtle
 * spring-driven underline meters inside the ROI KPI strip.
 */
export function computeKpiFillRatios(
  estimate: Pick<RoiEstimate, 'monthlyHoursSaved' | 'fteEquivalent' | 'annualManualHours'>,
): KpiFillRatios {
  const monthlyRaw = clampUnit(estimate.monthlyHoursSaved / 750);
  const fteRaw = clampUnit(estimate.fteEquivalent / 4.5);
  const manualRaw = clampUnit(estimate.annualManualHours / 24000);

  return {
    monthlyHours: monthlyRaw > 0 ? Number(Math.max(0.08, monthlyRaw).toFixed(4)) : 0,
    fteCapacity: fteRaw > 0 ? Number(Math.max(0.08, fteRaw).toFixed(4)) : 0,
    manualBaseline: manualRaw > 0 ? Number(Math.max(0.08, manualRaw).toFixed(4)) : 0,
  };
}
