import type { QualityTier } from './store';

export interface QualityProfile {
  particles: number;
  maxDpr: number;
}

export const QUALITY: Record<QualityTier, QualityProfile> = {
  high: { particles: 10000, maxDpr: 1.5 },
  mid: { particles: 4000, maxDpr: 1.25 },
  low: { particles: 2500, maxDpr: 1 },
};

const ORDER: QualityTier[] = ['high', 'mid', 'low'];

export function lowerTier(tier: QualityTier): QualityTier {
  const i = ORDER.indexOf(tier);
  return ORDER[Math.min(i + 1, ORDER.length - 1)];
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const attrs = { failIfMajorPerformanceCaveat: false };
    return Boolean(canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs));
  } catch {
    return false;
  }
}

export function readOverride(): 'fallback' | QualityTier | null {
  try {
    const value = new URLSearchParams(window.location.search).get('experience');
    if (value === 'fallback' || value === 'low' || value === 'mid' || value === 'high') return value;
  } catch {
    /* ignore */
  }
  return null;
}

export function isConstrainedDevice(): boolean {
  try {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (window.matchMedia('(max-width: 800px)').matches) return true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    if ((nav.hardwareConcurrency ?? 4) < 2) return true;
    if (nav.connection?.saveData) return true;
  } catch {
    return true;
  }
  return false;
}

export function detectTier(isSoftwareGl: boolean): QualityTier {
  if (isSoftwareGl) return 'low';
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency ?? 4;
  const saveData = nav.connection?.saveData;
  const width = window.innerWidth;
  if (saveData || cores < 4) return 'low';
  if (width < 800) return 'mid';
  if (cores >= 8 && width >= 1024) return 'high';
  return 'mid';
}

export interface FrameMonitorOptions {
  windowSize?: number;
  thresholdMs?: number;
  maxSampleMs?: number;
  cooldownFrames?: number;
}

export interface FrameMonitor {
  sample: (deltaMs: number) => boolean;
  reset: () => void;
  getAverageMs: () => number;
  getDowngradeCount: () => number;
}

export function createFrameMonitor(
  onDowngrade: (avgMs: number) => void,
  options?: FrameMonitorOptions,
): FrameMonitor {
  const windowSize = Math.max(8, options?.windowSize ?? 30);
  const thresholdMs = options?.thresholdMs ?? 42;
  const maxSampleMs = options?.maxSampleMs ?? 250;
  const cooldownFrames = Math.max(10, options?.cooldownFrames ?? 45);

  const samples: number[] = [];
  let sum = 0;
  let cooldown = 0;
  let downgrades = 0;

  return {
    sample(deltaMs: number): boolean {
      if (!Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > maxSampleMs) {
        return false;
      }

      if (cooldown > 0) {
        cooldown -= 1;
        return false;
      }

      samples.push(deltaMs);
      sum += deltaMs;
      if (samples.length > windowSize) {
        sum -= samples.shift() ?? 0;
      }

      if (samples.length < windowSize) return false;

      const avg = sum / samples.length;
      if (avg > thresholdMs) {
        downgrades += 1;
        samples.length = 0;
        sum = 0;
        cooldown = cooldownFrames;
        onDowngrade(avg);
        return true;
      }
      return false;
    },
    reset() {
      samples.length = 0;
      sum = 0;
      cooldown = 0;
    },
    getAverageMs() {
      return samples.length > 0 ? Math.round((sum / samples.length) * 10) / 10 : 0;
    },
    getDowngradeCount() {
      return downgrades;
    },
  };
}

