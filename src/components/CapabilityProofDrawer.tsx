import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { ServicePillar } from '../content/types';
import { getCapabilityProofMeta, type Lang } from '../utils/editorialShowcase';
import { getGeometricTabTransition } from '../utils/tabMotion';
import { CapabilityMicroDiagram } from './CapabilityMicroDiagram';

interface CapabilityProofDrawerProps {
  pillars: ServicePillar[];
  laneLabels: Record<'lead' | 'supporting', string>;
  lang: Lang;
  onNavigate: (href: string) => void;
  onPrefetch?: (href: string) => void;
}

export function CapabilityProofDrawer({
  pillars,
  laneLabels,
  lang,
  onNavigate,
  onPrefetch,
}: CapabilityProofDrawerProps) {
  const isBn = lang === 'bn';
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = Math.min(activeIndex, Math.max(0, pillars.length - 1));
  const activePillar = pillars[safeIndex];
  const meta = getCapabilityProofMeta(activePillar.slug, lang);
  const railTransition = getGeometricTabTransition(prefersReduced);

  const handleNav = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx + 1) % pillars.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx - 1 + pillars.length) % pillars.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(pillars.length - 1);
    }
  };

  return (
    <div className="cap-drawer">
      <div
        className="cap-drawer-index"
        role="tablist"
        aria-orientation="vertical"
        aria-label={isBn ? 'ইঞ্জিনিয়ারিং সক্ষমতা সূচি' : 'Engineering capabilities index'}
      >
        {pillars.map((pillar, idx) => {
          const isActive = idx === safeIndex;
          const tabId = `cap-tab-${pillar.slug}`;
          const panelId = `cap-panel-${pillar.slug}`;
          return (
            <button
              key={pillar.slug}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId}
              tabIndex={isActive ? 0 : -1}
              className={`cap-drawer-row${isActive ? ' is-active' : ''}`}
              onClick={() => setActiveIndex(idx)}
              onMouseEnter={() => onPrefetch?.('/services')}
              onKeyDown={(e) => handleKeyDown(e, idx)}
            >
              {isActive && (
                <motion.span
                  layoutId="cap-drawer-active-rail"
                  className="cap-drawer-rail"
                  transition={railTransition}
                  aria-hidden="true"
                />
              )}
              <span className="cap-drawer-num">0{idx + 1}</span>
              <span className="cap-drawer-row-body">
                <span className="cap-drawer-row-title">{pillar.title}</span>
                <span className="cap-drawer-row-lane">{laneLabels[pillar.lane]}</span>
              </span>
              <span className="cap-drawer-arrow" aria-hidden="true">
                ›
              </span>
            </button>
          );
        })}
      </div>

      <div
        id={`cap-panel-${activePillar.slug}`}
        role="tabpanel"
        aria-labelledby={`cap-tab-${activePillar.slug}`}
        className="cap-drawer-stage"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${lang}-${activePillar.slug}`}
            className="cap-drawer-plate"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: prefersReduced ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="cap-drawer-plate-top">
              <span className="cap-drawer-plate-kicker">
                0{safeIndex + 1} · {laneLabels[activePillar.lane]}
              </span>
              <span className="cap-drawer-plate-meta">{meta.timeline}</span>
            </div>

            <div className="cap-drawer-diagram-frame">
              <CapabilityMicroDiagram slug={activePillar.slug} />
            </div>

            <h3 className="cap-drawer-plate-title">{activePillar.title}</h3>
            <p className="cap-drawer-plate-summary">{activePillar.summary}</p>

            <dl className="cap-drawer-specs">
              <div>
                <dt>{isBn ? 'কী সমস্যার সমাধান' : 'When teams call us'}</dt>
                <dd>{activePillar.problem}</dd>
              </div>
              <div>
                <dt>{isBn ? 'মূল ডেলিভারেবল' : 'Primary artifact'}</dt>
                <dd>{meta.deliverable}</dd>
              </div>
            </dl>

            <ul className="cap-drawer-outputs">
              {activePillar.outputs.slice(0, 3).map((out) => (
                <li key={out}>{out}</li>
              ))}
            </ul>

            <div className="cap-drawer-actions">
              <a
                href={`/services#${activePillar.slug}`}
                className="text-link"
                onMouseEnter={() => onPrefetch?.('/services')}
                onFocus={() => onPrefetch?.('/services')}
                onClick={(e) => handleNav(e, `/services#${activePillar.slug}`)}
              >
                {isBn ? 'বিস্তারিত স্কোপ ও আর্কিটেকচার' : 'Inspect scope & blueprint'}{' '}
                <span aria-hidden="true">›</span>
              </a>
              <a
                href="/contact"
                className="cap-drawer-quiet-link"
                onMouseEnter={() => onPrefetch?.('/contact')}
                onFocus={() => onPrefetch?.('/contact')}
                onClick={(e) => handleNav(e, '/contact')}
              >
                {isBn ? 'এই ট্র্যাক নিয়ে কথা বলুন' : 'Discuss this track'}
              </a>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
