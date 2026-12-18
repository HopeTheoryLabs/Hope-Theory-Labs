export interface GeometricTabTransition {
  type?: 'spring';
  stiffness?: number;
  damping?: number;
  mass?: number;
  duration?: number;
}

/**
 * Returns a snappy, compositor-friendly spring transition for shared-element
 * geometric tab indicators, settling cleanly under 200ms without bouncy slop.
 * Collapses to instant transition when prefers-reduced-motion is active.
 */
export function getGeometricTabTransition(
  prefersReduced: boolean | null | undefined,
): GeometricTabTransition {
  if (prefersReduced) {
    return { duration: 0 };
  }
  return {
    type: 'spring',
    stiffness: 520,
    damping: 38,
    mass: 0.52,
  };
}
