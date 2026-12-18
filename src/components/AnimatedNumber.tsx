import { useEffect, useRef } from 'react';
import {
  animate as animateValue,
  motion,
  useAnimate,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import {
  formatAnimatedMetric,
  getCountDurationSec,
  getMetricDeltaDirection,
  type MetricFormatKind,
} from '../utils/animatedNumber';

export type AnimatedNumberVariant = 'hero' | 'emphasis' | 'kpi' | 'subtle';

interface AnimatedNumberProps {
  value: number;
  format?: MetricFormatKind;
  variant?: AnimatedNumberVariant;
  /** When true, performs a single smooth count-up from 0 on first scroll into view. */
  animateOnView?: boolean;
  className?: string;
}

const COUNT_EASE = [0.16, 1, 0.3, 1] as const;

const IMPULSE_CONFIG: Record<
  Exclude<AnimatedNumberVariant, 'subtle'>,
  { scale: number; y: number; stiffness: number; damping: number; mass: number }
> = {
  hero: { scale: 1.036, y: 4, stiffness: 360, damping: 22, mass: 0.56 },
  emphasis: { scale: 1.026, y: 2.5, stiffness: 400, damping: 24, mass: 0.52 },
  kpi: { scale: 1.02, y: 2, stiffness: 430, damping: 25, mass: 0.5 },
};

export function AnimatedNumber({
  value,
  format = 'integer',
  variant = 'subtle',
  animateOnView = false,
  className,
}: AnimatedNumberProps) {
  const prefersReduced = useReducedMotion();
  const safeTarget = Number.isFinite(value) ? Math.max(0, value) : 0;

  const [scope, animateElement] = useAnimate<HTMLSpanElement>();
  const isInView = useInView(scope, { once: true, amount: 0.15 });

  // Start at 0 only when scroll-into-view reveal is enabled and motion is allowed
  const motionValue = useMotionValue(animateOnView && !prefersReduced ? 0 : safeTarget);
  const display = useTransform(motionValue, (latest) =>
    formatAnimatedMetric(latest, format),
  );

  const hasRevealedRef = useRef<boolean>(!animateOnView || Boolean(prefersReduced));
  const prevValueRef = useRef<number>(safeTarget);
  const prevFormatRef = useRef<MetricFormatKind>(format);
  const lastShiftAtRef = useRef<number>(0);
  const lastPulseAtRef = useRef<number>(0);
  const activeCountRef = useRef<{ stop: () => void } | null>(null);
  const activePulseRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => {
      activeCountRef.current?.stop();
      activePulseRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    const el = scope.current;
    const previous = prevValueRef.current;
    const formatChanged = prevFormatRef.current !== format;
    prevValueRef.current = safeTarget;
    prevFormatRef.current = format;

    if (prefersReduced) {
      hasRevealedRef.current = true;
      activeCountRef.current?.stop();
      activePulseRef.current?.stop();
      motionValue.jump(safeTarget);
      if (el) {
        el.removeAttribute('data-animating');
        el.removeAttribute('data-trend');
      }
      return;
    }

    // Wait for first viewport entry before running initial scroll reveal
    if (!hasRevealedRef.current) {
      if (!isInView) {
        motionValue.jump(0);
        return;
      }
      hasRevealedRef.current = true;
      const revealDuration = getCountDurationSec(0, safeTarget, { isInitialReveal: true });
      if (revealDuration <= 0) {
        motionValue.jump(safeTarget);
        return;
      }
      if (el) {
        el.setAttribute('data-animating', 'true');
        el.setAttribute('data-trend', 'up');
      }
      activeCountRef.current?.stop();
      activeCountRef.current = animateValue(motionValue, safeTarget, {
        duration: revealDuration,
        ease: COUNT_EASE,
        onComplete: () => {
          if (el) {
            el.removeAttribute('data-animating');
            el.removeAttribute('data-trend');
          }
        },
      });
      return;
    }

    // Currency / format switch: snap numeric scale cleanly without rolling through wrong unit
    if (formatChanged) {
      activeCountRef.current?.stop();
      activePulseRef.current?.stop();
      motionValue.jump(safeTarget);
      if (el) {
        el.removeAttribute('data-animating');
        el.removeAttribute('data-trend');
        if (variant !== 'subtle') {
          activePulseRef.current = animateElement(
            el,
            { opacity: [0.55, 1], y: [3, 0] },
            { duration: 0.24, ease: COUNT_EASE },
          );
        }
      }
      return;
    }

    const currentRendered = motionValue.get();
    if (currentRendered === safeTarget && previous === safeTarget) return;

    const now = performance.now();
    const isScrubbing = now - lastShiftAtRef.current < 90;
    lastShiftAtRef.current = now;

    const direction = getMetricDeltaDirection(currentRendered, safeTarget);
    const duration = getCountDurationSec(currentRendered, safeTarget, { isScrubbing });

    if (duration <= 0) {
      motionValue.jump(safeTarget);
      return;
    }

    if (el && direction !== 0) {
      el.setAttribute('data-animating', 'true');
      el.setAttribute('data-trend', direction > 0 ? 'up' : 'down');
    }

    activeCountRef.current?.stop();
    activeCountRef.current = animateValue(motionValue, safeTarget, {
      duration,
      ease: COUNT_EASE,
      onComplete: () => {
        if (el) {
          el.removeAttribute('data-animating');
          el.removeAttribute('data-trend');
        }
      },
    });

    if (variant === 'subtle' || direction === 0 || !el) return;

    if (now - lastPulseAtRef.current < 85) return;
    lastPulseAtRef.current = now;

    const cfg = IMPULSE_CONFIG[variant];
    const startY = direction > 0 ? -cfg.y : cfg.y * 0.75;

    activePulseRef.current?.stop();
    activePulseRef.current = animateElement(
      el,
      variant === 'hero'
        ? {
            scale: [cfg.scale, 1],
            y: [startY, 0],
            textShadow: [
              direction > 0
                ? '0 0 22px rgba(226, 190, 110, 0.42)'
                : '0 0 14px rgba(154, 178, 210, 0.28)',
              '0 0 0px rgba(226, 190, 110, 0)',
            ],
          }
        : {
            scale: [cfg.scale, 1],
            y: [startY, 0],
          },
      {
        scale: {
          type: 'spring',
          stiffness: cfg.stiffness,
          damping: cfg.damping,
          mass: cfg.mass,
        },
        y: {
          type: 'spring',
          stiffness: cfg.stiffness,
          damping: cfg.damping,
          mass: cfg.mass,
        },
        textShadow: { duration: 0.55, ease: COUNT_EASE },
      },
    );
  }, [
    safeTarget,
    format,
    prefersReduced,
    variant,
    isInView,
    motionValue,
    animateElement,
    scope,
  ]);

  const targetFormatted = formatAnimatedMetric(safeTarget, format);

  return (
    <motion.span
      ref={scope}
      className={
        className
          ? `roi-animated-num roi-animated-num--${variant} ${className}`
          : `roi-animated-num roi-animated-num--${variant}`
      }
      aria-label={targetFormatted}
      data-value={targetFormatted}
    >
      {display}
    </motion.span>
  );
}
