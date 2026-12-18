import { formatUsd } from './currency';
import { formatBdt } from './siteLogic';

export type MetricFormatKind = 'integer' | 'bdt' | 'usd' | 'decimal1' | 'percent';

export interface MetricSpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
  restDelta: number;
  restSpeed: number;
}

export interface CountDurationOptions {
  /** True when the user is actively scrubbing a slider (rapid consecutive updates). */
  isScrubbing?: boolean;
  /** True for the first scroll-into-view entrance count-up. */
  isInitialReveal?: boolean;
}

/**
 * Overdamped count-up spring tuned so numeric values glide briskly without
 * overshooting past valid bounds (e.g. >100% recovery or negative hours).
 */
export function getCountSpringConfig(format: MetricFormatKind): MetricSpringConfig {
  switch (format) {
    case 'decimal1':
      return {
        stiffness: 180,
        damping: 26,
        mass: 0.7,
        restDelta: 0.02,
        restSpeed: 0.05,
      };
    case 'bdt':
      return {
        stiffness: 180,
        damping: 26,
        mass: 0.7,
        restDelta: 5,
        restSpeed: 5,
      };
    case 'usd':
      return {
        stiffness: 180,
        damping: 26,
        mass: 0.7,
        restDelta: 1,
        restSpeed: 1,
      };
    case 'percent':
      return {
        stiffness: 180,
        damping: 26,
        mass: 0.7,
        restDelta: 0.25,
        restSpeed: 0.5,
      };
    case 'integer':
    default:
      return {
        stiffness: 180,
        damping: 26,
        mass: 0.7,
        restDelta: 0.5,
        restSpeed: 0.5,
      };
  }
}

/**
 * Computes an adaptive count-up duration (in seconds) based on shift magnitude:
 * - Rapid slider scrubbing tracks tightly (0.22s) so controls stay locked to input.
 * - Discrete preset / checkbox / adoption shifts roll smoothly (0.44s–0.74s)
 *   scaled logarithmically by the relative change so every digit shift reads cleanly.
 * - First viewport entrance gets a grounded 0.85s count-up.
 */
export function getCountDurationSec(
  previous: number,
  next: number,
  options: CountDurationOptions = {},
): number {
  if (!Number.isFinite(previous) || !Number.isFinite(next) || previous === next) {
    return 0;
  }
  if (options.isInitialReveal) {
    return 0.85;
  }
  if (options.isScrubbing) {
    return 0.22;
  }
  const absDelta = Math.abs(next - previous);
  const baseline = Math.max(1, Math.abs(previous), Math.abs(next));
  const relative = absDelta / baseline; // 0..1
  // Combine relative change and log magnitude for natural pacing across small & large metrics
  const magnitudeFactor = Math.min(1, Math.log10(absDelta + 1) / 5);
  const blend = Math.min(1, relative * 0.65 + magnitudeFactor * 0.35);
  return Number((0.44 + blend * 0.3).toFixed(2));
}

/**
 * Formats an interpolated numeric frame cleanly without negative zero or NaN.
 */
export function formatAnimatedMetric(rawValue: number, format: MetricFormatKind): string {
  const safe = Number.isFinite(rawValue) ? Math.max(0, rawValue) : 0;

  switch (format) {
    case 'bdt':
      return formatBdt(Math.round(safe));
    case 'usd':
      return formatUsd(Math.round(safe));
    case 'decimal1': {
      const rounded = Math.round(safe * 10) / 10;
      return (rounded === 0 ? 0 : rounded).toFixed(1);
    }
    case 'percent': {
      const clamped = Math.min(100, Math.round(safe));
      return `${clamped}%`;
    }
    case 'integer':
    default:
      return Math.round(safe).toLocaleString('en-US');
  }
}

/**
 * Formats a clean signed delta string (using true minus U+2212) for transient
 * directional shift cues on primary ROI metrics. Returns null when unchanged.
 */
export function formatSignedMetricDelta(
  delta: number,
  format: MetricFormatKind,
): string | null {
  if (!Number.isFinite(delta)) return null;
  const threshold = format === 'decimal1' ? 0.05 : 0.5;
  if (Math.abs(delta) < threshold) return null;
  const sign = delta > 0 ? '+' : '\u2212';
  return `${sign}${formatAnimatedMetric(Math.abs(delta), format)}`;
}

/**
 * Returns a subtle vertical impulse direction (+1 when increasing, -1 when decreasing)
 * so spring micro-shifts reflect whether the metric went up or down.
 */
export function getMetricDeltaDirection(previous: number, next: number): -1 | 0 | 1 {
  if (!Number.isFinite(previous) || !Number.isFinite(next) || previous === next) {
    return 0;
  }
  return next > previous ? 1 : -1;
}
