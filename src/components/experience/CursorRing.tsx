import { useEffect, useRef } from 'react';

function resolveCursorLabel(target: Element): { hot: boolean; label: string } {
  const annotated = target.closest('[data-cursor]');
  if (annotated) {
    const custom = annotated.getAttribute('data-cursor')?.trim() ?? '';
    return { hot: true, label: custom };
  }
  if (target.closest('.diagram-preview-trigger, .game-preview-trigger, .diagram-inline-btn')) {
    return { hot: true, label: 'INSPECT' };
  }
  if (target.closest('.game-preview-cta')) {
    return { hot: true, label: 'PLAY' };
  }
  if (target.closest('.flow-tracer-btn, .flow-node')) {
    return { hot: true, label: 'TRACE' };
  }
  if (target.closest('a, button, input, textarea, select, summary, .primary-cta, .cta')) {
    return { hot: true, label: '' };
  }
  return { hot: false, label: '' };
}

export function CursorRing() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (
      !el ||
      window.matchMedia('(hover: none)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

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
      cx += dx * 0.28;
      cy += dy * 0.28;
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
      const { hot, label } = resolveCursorLabel(t);
      el.classList.toggle('is-hot', hot);
      el.classList.toggle('has-label', Boolean(label));
      if (labelRef.current) {
        labelRef.current.textContent = label;
      }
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
  }, []);

  return (
    <div ref={ref} className="experience-cursor machined-reticle" aria-hidden="true">
      <span className="reticle-frame">
        <i className="reticle-tl" />
        <i className="reticle-tr" />
        <i className="reticle-bl" />
        <i className="reticle-br" />
        <i className="reticle-core" />
      </span>
      <span ref={labelRef} className="reticle-label" />
    </div>
  );
}
