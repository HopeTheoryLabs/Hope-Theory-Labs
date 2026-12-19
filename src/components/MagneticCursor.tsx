import { useEffect, useRef } from 'react';
import {
  computeMagneticPull,
  getCursorRingMetrics,
  isCursorSettled,
  isTextInputTarget,
  resolveCursorSurfaceTone,
  resolveMagneticTarget,
  stepCursorSpring,
  type CursorSurfaceTone,
  type CursorVisualState,
  type MagneticTargetKind,
} from '../utils/magneticCursor';

interface ElementSpringState {
  cx: number;
  cy: number;
  cs: number;
  tx: number;
  ty: number;
  ts: number;
}

export function MagneticCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointerMq.matches || reducedMotionMq.matches) return;

    const ringEl = ringRef.current;
    const dotEl = dotRef.current;
    if (!ringEl || !dotEl) return;

    let visible = false;
    let pressed = false;
    let pointerX = -100;
    let pointerY = -100;
    let ringX = -100;
    let ringY = -100;
    let ringTargetX = -100;
    let ringTargetY = -100;

    let currentState: CursorVisualState = 'idle';
    let currentSurface: CursorSurfaceTone = 'dark';
    let hoveredEl: HTMLElement | null = null;
    let hoveredKind: MagneticTargetKind | null = null;
    let hoveredPullEnabled = false;

    const elementSprings = new Map<HTMLElement, ElementSpringState>();
    let rafId = 0;
    let lastFrameMs = 0;

    const applyRingVisuals = (state: CursorVisualState, surface: CursorSurfaceTone) => {
      const metrics = getCursorRingMetrics(state);
      ringEl.dataset.state = state;
      ringEl.dataset.surface = surface;
      ringEl.style.setProperty('--cursor-size', `${metrics.sizePx}px`);
      ringEl.style.setProperty('--cursor-ring-opacity', visible ? String(metrics.ringOpacity) : '0');
      ringEl.style.setProperty('--cursor-fill-alpha', String(metrics.fillAlpha));
      ringEl.style.setProperty('--cursor-border-alpha', String(metrics.borderAlpha));

      dotEl.dataset.state = state;
      dotEl.dataset.surface = surface;
      dotEl.style.setProperty('--cursor-dot-scale', String(metrics.dotScale));
      dotEl.style.setProperty(
        '--cursor-dot-opacity',
        visible && metrics.dotScale > 0 ? '0.92' : '0',
      );
    };

    const setVisible = (next: boolean) => {
      if (visible === next) return;
      visible = next;
      ringEl.dataset.visible = next ? 'true' : 'false';
      dotEl.dataset.visible = next ? 'true' : 'false';
      applyRingVisuals(currentState, currentSurface);
    };

    const releaseHovered = () => {
      if (hoveredEl) {
        const spring = elementSprings.get(hoveredEl);
        if (spring) {
          spring.tx = 0;
          spring.ty = 0;
          spring.ts = 1;
        }
      }
      hoveredEl = null;
      hoveredKind = null;
      hoveredPullEnabled = false;
    };

    const updatePullForHovered = () => {
      if (!hoveredEl || !hoveredKind || !hoveredPullEnabled) {
        ringTargetX = pointerX;
        ringTargetY = pointerY;
        return;
      }

      const existing = elementSprings.get(hoveredEl) ?? {
        cx: 0,
        cy: 0,
        cs: 1,
        tx: 0,
        ty: 0,
        ts: 1,
      };
      const rawRect = hoveredEl.getBoundingClientRect();
      const safeScale = existing.cs || 1;
      const baseWidth = rawRect.width / safeScale;
      const baseHeight = rawRect.height / safeScale;
      const baseRect = {
        left: rawRect.left - existing.cx + (rawRect.width - baseWidth) / 2,
        top: rawRect.top - existing.cy + (rawRect.height - baseHeight) / 2,
        width: baseWidth,
        height: baseHeight,
      };

      const pull = computeMagneticPull({
        pointerX,
        pointerY,
        rect: baseRect,
        kind: hoveredKind,
        pullEnabled: hoveredPullEnabled,
      });

      existing.tx = pull.tx;
      existing.ty = pull.ty;
      existing.ts = pressed ? 0.985 : pull.scale;
      elementSprings.set(hoveredEl, existing);

      // Subtle 18% ring attraction toward the hovered control center
      const centerX = baseRect.left + baseRect.width / 2;
      const centerY = baseRect.top + baseRect.height / 2;
      ringTargetX = pointerX + (centerX - pointerX) * 0.18;
      ringTargetY = pointerY + (centerY - pointerY) * 0.18;
    };

    const tick = (nowMs: number) => {
      const dtMs = lastFrameMs > 0 ? nowMs - lastFrameMs : 16;
      lastFrameMs = nowMs;

      const nextRing = stepCursorSpring({
        currentX: ringX,
        currentY: ringY,
        targetX: ringTargetX,
        targetY: ringTargetY,
        dtMs,
        speed: 19,
      });
      ringX = nextRing.x;
      ringY = nextRing.y;
      ringEl.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0) translate(-50%, -50%)`;

      let anyElementMoving = false;
      for (const [el, s] of elementSprings.entries()) {
        if (!el.isConnected) {
          elementSprings.delete(el);
          continue;
        }
        const nextPos = stepCursorSpring({
          currentX: s.cx,
          currentY: s.cy,
          targetX: s.tx,
          targetY: s.ty,
          dtMs,
          speed: 16,
        });
        const nextScaleStep = stepCursorSpring({
          currentX: s.cs,
          currentY: 0,
          targetX: s.ts,
          targetY: 0,
          dtMs,
          speed: 18,
        });
        s.cx = nextPos.x;
        s.cy = nextPos.y;
        s.cs = nextScaleStep.x;

        const isAtRest =
          s.tx === 0 &&
          s.ty === 0 &&
          s.ts === 1 &&
          isCursorSettled(s.cx, s.cy, 0, 0, 0.05) &&
          Math.abs(s.cs - 1) <= 0.001;

        if (isAtRest) {
          el.removeAttribute('data-magnetic-active');
          el.style.removeProperty('--mag-x');
          el.style.removeProperty('--mag-y');
          el.style.removeProperty('--mag-scale');
          elementSprings.delete(el);
        } else {
          el.setAttribute('data-magnetic-active', 'true');
          el.style.setProperty('--mag-x', `${s.cx.toFixed(2)}px`);
          el.style.setProperty('--mag-y', `${s.cy.toFixed(2)}px`);
          el.style.setProperty('--mag-scale', s.cs.toFixed(4));
          const settledTarget =
            isCursorSettled(s.cx, s.cy, s.tx, s.ty, 0.05) &&
            Math.abs(s.cs - s.ts) <= 0.001;
          if (!settledTarget) {
            anyElementMoving = true;
          }
        }
      }

      const ringSettled = isCursorSettled(ringX, ringY, ringTargetX, ringTargetY, 0.08);
      if (!ringSettled || anyElementMoving) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ringX = ringTargetX;
        ringY = ringTargetY;
        ringEl.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0) translate(-50%, -50%)`;
        rafId = 0;
        lastFrameMs = 0;
      }
    };

    const scheduleTick = () => {
      if (rafId === 0) {
        lastFrameMs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const evaluateTarget = (rawTarget: EventTarget | null) => {
      const targetEl = rawTarget instanceof Element ? rawTarget : null;
      const surface = resolveCursorSurfaceTone(targetEl);

      if (isTextInputTarget(targetEl)) {
        releaseHovered();
        currentState = 'input';
        currentSurface = surface;
        ringTargetX = pointerX;
        ringTargetY = pointerY;
        applyRingVisuals(currentState, currentSurface);
        return;
      }

      const resolved = resolveMagneticTarget(targetEl);
      if (resolved && resolved.element instanceof HTMLElement) {
        if (hoveredEl && hoveredEl !== resolved.element) {
          releaseHovered();
        }
        hoveredEl = resolved.element;
        hoveredKind = resolved.kind;
        hoveredPullEnabled = resolved.pullEnabled;
        currentState = pressed ? 'pressed' : resolved.kind;
        currentSurface = surface;
        updatePullForHovered();
      } else {
        if (hoveredEl) {
          releaseHovered();
        }
        currentState = pressed ? 'pressed' : 'idle';
        currentSurface = surface;
        ringTargetX = pointerX;
        ringTargetY = pointerY;
      }

      applyRingVisuals(currentState, currentSurface);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerX = e.clientX;
      pointerY = e.clientY;

      if (!visible) {
        ringX = pointerX;
        ringY = pointerY;
        ringTargetX = pointerX;
        ringTargetY = pointerY;
        ringEl.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0) translate(-50%, -50%)`;
        setVisible(true);
      }

      dotEl.style.transform = `translate3d(${pointerX.toFixed(2)}px, ${pointerY.toFixed(2)}px, 0) translate(-50%, -50%) scale(var(--cursor-dot-scale, 1))`;
      evaluateTarget(e.target);
      scheduleTick();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pressed = true;
      evaluateTarget(e.target);
      scheduleTick();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pressed = false;
      evaluateTarget(e.target);
      scheduleTick();
    };

    const onWindowLeave = () => {
      pressed = false;
      releaseHovered();
      setVisible(false);
      scheduleTick();
    };

    const onScroll = () => {
      if (hoveredEl) {
        releaseHovered();
        currentState = 'idle';
        ringTargetX = pointerX;
        ringTargetY = pointerY;
        applyRingVisuals(currentState, currentSurface);
        scheduleTick();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onWindowLeave);
    window.addEventListener('blur', onWindowLeave);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onWindowLeave);
      window.removeEventListener('blur', onWindowLeave);
      window.removeEventListener('scroll', onScroll);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      for (const el of elementSprings.keys()) {
        el.removeAttribute('data-magnetic-active');
        el.style.removeProperty('--mag-x');
        el.style.removeProperty('--mag-y');
        el.style.removeProperty('--mag-scale');
      }
      elementSprings.clear();
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        className="magnetic-cursor-ring"
        aria-hidden="true"
        data-visible="false"
        data-state="idle"
        data-surface="dark"
      />
      <div
        ref={dotRef}
        className="magnetic-cursor-dot"
        aria-hidden="true"
        data-visible="false"
        data-state="idle"
        data-surface="dark"
      />
    </>
  );
}
