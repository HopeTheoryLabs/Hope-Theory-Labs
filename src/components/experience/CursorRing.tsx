import { useEffect, useRef } from 'react';
import { useExperienceMode } from './mode';

export function CursorRing() {
  const mode = useExperienceMode();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== 'webgl') return;
    const el = ref.current;
    if (!el || window.matchMedia('(hover: none)').matches) return;

    let initialized = false;
    let cx = 0;
    let cy = 0;
    let tx = 0;
    let ty = 0;
    let rafId = 0;

    const render = () => {
      rafId = 0;
      const dx = tx - cx;
      const dy = ty - cy;
      if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
        cx = tx;
        cy = ty;
        el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        return;
      }
      cx += dx * 0.22;
      cy += dy * 0.22;
      el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      rafId = window.requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!initialized) {
        initialized = true;
        cx = tx;
        cy = ty;
        el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
      el.style.opacity = '1';
    };

    const onOver = (e: PointerEvent) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      el.classList.toggle(
        'is-hot',
        Boolean(t.closest('a,button,.flow-node,.flow-tracer-btn,input,textarea,.primary-cta,.cta')),
      );
    };

    const onHide = () => {
      el.style.opacity = '0';
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    document.documentElement.addEventListener('pointerleave', onHide);
    window.addEventListener('blur', onHide);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      document.documentElement.removeEventListener('pointerleave', onHide);
      window.removeEventListener('blur', onHide);
    };
  }, [mode]);

  if (mode !== 'webgl') return null;
  return <div ref={ref} className="experience-cursor" aria-hidden="true" />;
}
