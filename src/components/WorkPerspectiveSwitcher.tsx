import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  getWorkLensContent,
  getWorkLensTabs,
  type Lang,
  type WorkLensId,
} from '../utils/editorialShowcase';
import { getGeometricTabTransition } from '../utils/tabMotion';

interface WorkPerspectiveSwitcherProps {
  slug: string;
  lang: Lang;
  idPrefix?: string;
}

export function WorkPerspectiveSwitcher({
  slug,
  lang,
  idPrefix = 'lens',
}: WorkPerspectiveSwitcherProps) {
  const isBn = lang === 'bn';
  const prefersReduced = useReducedMotion();
  const [lens, setLens] = useState<WorkLensId>('client');

  const tabs = getWorkLensTabs(lang);
  const content = getWorkLensContent(slug, lens, lang);
  const tabTransition = getGeometricTabTransition(prefersReduced);
  const layoutGroupId = `${idPrefix}-${slug}-plate`;

  return (
    <div className="work-lens">
      <div className="work-lens-head">
        <span className="work-lens-kicker">
          {isBn ? 'দৃষ্টিভঙ্গি নির্বাচন করুন' : 'Inspect lens'}
        </span>
        <div
          className="work-lens-tabs"
          role="tablist"
          aria-label={isBn ? 'কেস স্টাডি দৃষ্টিভঙ্গি' : 'Case study perspective'}
        >
          {tabs.map((tab) => {
            const isActive = tab.id === lens;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`work-lens-btn${isActive ? ' is-active' : ''}`}
                onClick={() => setLens(tab.id)}
              >
                {isActive && (
                  <motion.span
                    layoutId={layoutGroupId}
                    className="work-lens-plate"
                    transition={tabTransition}
                    aria-hidden="true"
                  />
                )}
                <span className="geo-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${slug}-${lens}-${lang}`}
          role="tabpanel"
          className="work-lens-body"
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReduced ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="work-lens-headline-row">
            <h4>{content.headline}</h4>
            <span className="work-lens-spec">
              <em>{content.specLabel}:</em> {content.specValue}
            </span>
          </div>
          <p className="work-lens-summary">{content.summary}</p>
          <ul className="work-lens-points">
            {content.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
