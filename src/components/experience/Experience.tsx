import { Component, lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CursorRing } from './CursorRing';
import { NodeLabels } from './NodeLabels';
import { detectSoftwareWebGL, detectTier, detectWebGL, isConstrainedDevice, readOverride } from './quality';
import { useExperienceMode, useReducedMotion } from './mode';
import { experienceActions, type QualityTier } from './store';
import { useNarrativeTracking } from './useNarrativeTracking';

const ExperienceCanvas = lazy(() => import('./ExperienceCanvas'));

const FINE_POINTER = '(pointer: fine)';

function subscribeFinePointer(cb: () => void) {
  const mq = window.matchMedia(FINE_POINTER);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getFinePointer() {
  return window.matchMedia(FINE_POINTER).matches;
}

export function Experience() {
  useNarrativeTracking();
  const mode = useExperienceMode();
  const reduced = useReducedMotion();
  const [plan, setPlan] = useState<{ tier: QualityTier; isSoftwareGl: boolean; introStart: number } | null>(() => {
    if (typeof window === 'undefined') return null;
    const override = readOverride();
    if (override === 'fallback' || (!override && isConstrainedDevice())) {
      return null;
    }
    if (!detectWebGL()) {
      return null;
    }
    const isSoftwareGl = detectSoftwareWebGL();
    const tier = override ?? detectTier(isSoftwareGl);
    return { tier, isSoftwareGl, introStart: performance.now() };
  });
  const [live, setLive] = useState(false);
  const [activated, setActivated] = useState(() => {
    if (typeof window === 'undefined') return false;
    const override = readOverride();
    return Boolean(override && override !== 'fallback');
  });
  const finePointer = useSyncExternalStore(subscribeFinePointer, getFinePointer, () => false);

  useEffect(() => {
    if (!plan || activated) return;
    const activate = () => setActivated(true);
    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'pointermove',
      'wheel',
      'scroll',
      'keydown',
      'touchstart',
    ];
    for (const evt of events) {
      window.addEventListener(evt, activate, { passive: true, once: true });
    }
    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, activate);
      }
    };
  }, [plan, activated]);

  useEffect(() => {
    if (!plan) {
      experienceActions.setMode('fallback');
    }
  }, [plan]);

  const handleReady = useCallback(() => {
    experienceActions.setMode('webgl');
    setLive(true);
  }, []);

  const handleFailure = useCallback((reason: string) => {
    console.warn(`[experience] falling back to static core (${reason})`);
    setPlan(null);
    setLive(false);
    experienceActions.setMode('fallback');
  }, []);

  useEffect(() => {
    document.documentElement.dataset.experience = mode;
    document.documentElement.classList.toggle('nogl', mode === 'fallback');
  }, [mode]);

  return (
    <>
      {finePointer && !reduced && <CursorRing />}
      {plan && mode !== 'fallback' && (
        <div className={`experience-layer${live ? ' is-live' : ''}`} aria-hidden="true">
          {activated && (
            <ExperienceBoundary onError={handleFailure}>
              <Suspense fallback={null}>
                <ExperienceCanvas
                  initialTier={plan.tier}
                  isSoftwareGl={plan.isSoftwareGl}
                  reduced={reduced}
                  introStart={plan.introStart}
                  onReady={handleReady}
                  onFailure={handleFailure}
                />
              </Suspense>
            </ExperienceBoundary>
          )}
          <NodeLabels />
        </div>
      )}
    </>
  );
}

class ExperienceBoundary extends Component<
  { children: ReactNode; onError: (reason: string) => void },
  { broken: boolean }
> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch(error: unknown) {
    console.error('[experience] runtime error', error);
    this.props.onError('runtime');
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}
