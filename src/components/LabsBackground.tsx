import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  base: number;
}

const COUNT_MOBILE = 60;
const COUNT_DESKTOP = 140;
const MIN_OPACITY = 0.15;
const MAX_OPACITY = 0.4;
const DRIFT = 3.5;

export default function LabsBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    const ctx = canvasEl?.getContext('2d') ?? null;
    if (!canvasEl || !ctx) return;

    const canvas: HTMLCanvasElement = canvasEl;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 767px)');
    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = false;
    let running = false;
    let last = 0;

    function seed() {
      const count = mobile.matches ? COUNT_MOBILE : COUNT_DESKTOP;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() * 2 - 1) * DRIFT,
        vy: (Math.random() * 2 - 1) * DRIFT,
        r: 0.6 + Math.random() * 1.2,
        base: MIN_OPACITY + Math.random() * (MAX_OPACITY - MIN_OPACITY),
      }));
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function step(dt: number) {
      ctx!.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (dt > 0) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.x < -4) p.x = width + 4;
          else if (p.x > width + 4) p.x = -4;
          if (p.y < -4) p.y = height + 4;
          else if (p.y > height + 4) p.y = -4;
        }
        ctx!.fillStyle = `rgba(184, 137, 47, ${Math.min(p.base, MAX_OPACITY).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function frame(now: number) {
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      step(dt);
      raf = window.requestAnimationFrame(frame);
    }

    function start() {
      if (running || !visible) return;
      running = true;
      if (reduced.matches || mobile.matches) {
        step(0);
        running = false;
      } else {
        last = performance.now();
        raf = window.requestAnimationFrame(frame);
      }
    }

    function stop() {
      running = false;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    resize();
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0 },
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onResize = () => {
      resize();
      if (running) last = performance.now();
      else if (reduced.matches) step(0);
    };
    window.addEventListener('resize', onResize);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
