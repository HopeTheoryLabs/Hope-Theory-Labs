import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { getGeometricTabTransition } from '../utils/tabMotion';
import { experienceActions } from './experience/store';
import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

export function HowItWorksTimeline() {
  const content = useContent();
  const prefersReduced = useReducedMotion();
  const tabTransition = getGeometricTabTransition(prefersReduced);
  const [active, setActive] = useState(0);

  useEffect(() => {
    experienceActions.setStep(active);
  }, [active]);

  return (
    <section id="how" className="how-section how-section-html border-b border-paper/10" aria-labelledby="how-heading">
      <SectionMarker index="005" />
      <div className="how-head scene-copy">
        <p className="eyebrow">{content.howItWorks.eyebrow}</p>
        <h2 id="how-heading">{content.howItWorks.heading}</h2>
        <div className="how-steps" role="group" aria-label={content.howItWorks.heading}>
          {content.howItWorks.steps.map((step, index) => {
            const isActive = active === index;
            return (
              <button
                type="button"
                key={step.label}
                aria-current={isActive ? 'step' : undefined}
                className={`how-step${isActive ? ' is-active' : ''}`}
                onClick={() => {
                  setActive(index);
                  experienceActions.requestBurst();
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="geo-how-step-beam"
                    className="geo-how-beam"
                    aria-hidden="true"
                    transition={tabTransition}
                  />
                )}
                <b>0{index + 1}</b>
                {step.label}
              </button>
            );
          })}
        </div>
        <p className="how-step-text" aria-live="polite">
          {content.howItWorks.steps[active]?.description}
        </p>
      </div>
    </section>
  );
}
