import { useEffect, useRef } from 'react';
import { NoToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { createFrameMonitor, lowerTier, QUALITY } from './quality';
import { SceneRig } from './scene/rig';
import { experienceActions, frameState, registerInvalidator, type QualityTier } from './store';

interface Props {
  initialTier: QualityTier;
  isSoftwareGl: boolean;
  reduced: boolean;
  introStart: number;
  onReady: () => void;
  onFailure: (reason: string) => void;
}

declare global {
  interface Window {
    __htlExperience?: {
      tier: QualityTier;
      dpr: number;
      isSoftwareGl: boolean;
      renderer: string;
      readonly avgFrameMs: number;
      readonly downgrades: number;
      readonly progress: { t: number; pp: number; scrollY: number };
      readonly frames: number;
    };
  }
}

export default function ExperienceCanvas({
  initialTier,
  isSoftwareGl,
  reduced,
  introStart,
  onReady,
  onFailure,
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({ reduced, introStart, onReady, onFailure });
  useEffect(() => {
    propsRef.current = { reduced, introStart, onReady, onFailure };
  }, [reduced, introStart, onReady, onFailure]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
        failIfMajorPerformanceCaveat: false,
      });
    } catch {
      propsRef.current.onFailure('webgl-init');
      return;
    }

    let currentTier: QualityTier = initialTier;
    renderer.toneMapping = NoToneMapping;
    renderer.setClearColor(0x000000, 0);
    let currentDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, QUALITY[currentTier].maxDpr);
    renderer.setPixelRatio(currentDpr);

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.className = 'experience-canvas';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.dataset.testid = 'htl-webgl-canvas';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 11);

    const rig = new SceneRig(currentTier);
    scene.add(rig.coreGroup);
    scene.add(rig.flowGroup);
    scene.add(rig.stars);

    experienceActions.setTier(currentTier);

    const frameMonitor = createFrameMonitor(() => {
      const nextTier = lowerTier(currentTier);
      if (nextTier === currentTier) return;
      currentTier = nextTier;
      currentDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, QUALITY[currentTier].maxDpr);
      renderer.setPixelRatio(currentDpr);
      rig.setTier(currentTier);
      experienceActions.setTier(currentTier);
      if (window.__htlExperience) {
        window.__htlExperience.tier = currentTier;
        window.__htlExperience.dpr = currentDpr;
      }
    });

    let failed = false;
    const fail = (reason: string) => {
      if (failed) return;
      failed = true;
      propsRef.current.onFailure(reason);
    };

    renderer.debug.onShaderError = (_gl, _program, vs, fs) => {
      console.error('[experience] shader error', vs, fs);
      fail('shader');
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      fail('context-lost');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, { once: true });

    const glCtx = renderer.getContext();
    const info = glCtx.getParameter(glCtx.VERSION) as string;
    window.__htlExperience = {
      tier: currentTier,
      dpr: currentDpr,
      isSoftwareGl,
      renderer: typeof info === 'string' ? info : 'webgl',
      get avgFrameMs() {
        return frameMonitor.getAverageMs();
      },
      get downgrades() {
        return frameMonitor.getDowngradeCount();
      },
      get frames() {
        return renderer.info.render.frame;
      },
      get progress() {
        return { t: frameState.t, pp: frameState.pp, scrollY: frameState.scrollY };
      },
    };

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        fail('compile');
        return;
      }
    }

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let readyFired = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl2.fenceSync === 'function') {
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl2.deleteSync(sync);
            return;
          }
          const state = sync ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
          if (state === gl2.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl2.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(cb, 80);
      }
    };

    const drawOneFrame = () => {
      if (disposed || failed) return;
      const now = performance.now();
      const deltaMs = now - lastTime;
      const dt = deltaMs / 1000;
      lastTime = now;

      if (!isSoftwareGl && !propsRef.current.reduced && currentTier !== 'low') {
        frameMonitor.sample(deltaMs);
      }

      const dx = frameState.dragDx;
      frameState.dragDx = 0;
      rig.applyDragDelta(dx);

      const cw = Math.max(1, container.clientWidth || window.innerWidth);
      const ch = Math.max(1, container.clientHeight || window.innerHeight);

      rig.update({
        camera,
        width: cw,
        height: ch,
        pixelRatio: renderer.getPixelRatio(),
        dt,
        reduced: propsRef.current.reduced,
        introStart: propsRef.current.introStart,
      });

      renderer.render(scene, camera);

      if (!readyFired) {
        readyFired = true;
        propsRef.current.onReady();
      }
    };

    let renderBusy = false;
    let renderDirty = false;

    const requestDemandRender = () => {
      if (disposed || failed || document.hidden) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        drawOneFrame();
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestDemandRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const tick = () => {
      if (disposed || failed) return;
      if (document.hidden) return;
      if (propsRef.current.reduced) return;
      drawOneFrame();
      if (isSoftwareGl) afterDraw(tick);
      else rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (disposed || failed || document.hidden) return;
      if (propsRef.current.reduced) {
        requestDemandRender();
      } else {
        lastTime = performance.now();
        frameMonitor.reset();
        tick();
      }
    };

    registerInvalidator(() => {
      if (propsRef.current.reduced) requestDemandRender();
    });

    const onResize = () => {
      if (disposed) return;
      const cw = Math.max(1, container.clientWidth || window.innerWidth);
      const ch = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch, false);
      if (propsRef.current.reduced) requestDemandRender();
    };

    const onVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timerId);
        frameMonitor.reset();
      } else {
        startLoop();
      }
    };

    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    startLoop();

    return () => {
      disposed = true;
      registerInvalidator(null);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      rig.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [initialTier, isSoftwareGl]);

  return (
    <div
      ref={mountRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      aria-hidden="true"
    />
  );
}
