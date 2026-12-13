import { Component, lazy, Suspense, useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CursorRing } from './CursorRing';
import { IntroOverlay } from './IntroOverlay';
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

export function Experience({ showIntro = true }: { showIntro?: boolean }) {
  useNarrativeTracking();
  const mode = useExperienceMode();
  const reduced = useReducedMotion();
  const [plan, setPlan] = useState<{ tier: QualityTier; isSoftwareGl: boolean; introStart: number } | null>(null);
  const [live, setLive] = useState(false);
  const finePointer = useSyncExternalStore(subscribeFinePointer, getFinePointer, () => false);

  useEffect(() => {
    const override = readOverride();
    if (override === 'fallback' || (!override && isConstrainedDevice())) {
      experienceActions.setMode('fallback');
      return;
    }
    if (!detectWebGL()) {
      experienceActions.setMode('fallback');
      return;
    }
    const isSoftwareGl = detectSoftwareWebGL();
    const tier = override ?? detectTier(isSoftwareGl);
    setPlan({ tier, isSoftwareGl, introStart: performance.now() });
  }, []);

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

  if (!plan || mode === 'fallback') return null;

  return (
    <>
      {showIntro && <IntroOverlay />}
      {finePointer && <CursorRing />}
      <div className={`experience-layer${live ? ' is-live' : ''}`} aria-hidden="true">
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
        <NodeLabels />
      </div>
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
