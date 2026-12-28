import { lazy, Suspense } from 'react';
import { useExperienceMode } from './experience/mode';

const LabsBackground = lazy(() => import('./LabsBackground'));

export function StudioAtmosphere({ showAmbientStars = true }: { showAmbientStars?: boolean }) {
  const mode = useExperienceMode();

  return (
    <>
      <div className="studio-atmosphere-glow" aria-hidden="true" />
      {showAmbientStars && mode !== 'webgl' && (
        <div className="studio-ambient-stars" aria-hidden="true">
          <Suspense fallback={null}>
            <LabsBackground />
          </Suspense>
        </div>
      )}
      <div className="studio-grid" aria-hidden="true" />
      <div className="studio-film-grain" aria-hidden="true" />
    </>
  );
}
