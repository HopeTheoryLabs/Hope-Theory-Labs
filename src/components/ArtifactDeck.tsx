import { useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import shonchoyDeskImg from '../assets/images/work_shonchoy_desk_1797711405066.jpg';
import rollersMobileImg from '../assets/images/work_rollers_mobile_1797711406054.jpg';
import emberfallArcadeImg from '../assets/images/work_emberfall_arcade_1797711406962.jpg';
import htlPlatformImg from '../assets/images/work_htl_platform_1798053209383.jpg';
import type { WorkCaseStudy } from '../content/types';
import { WORK_DIAGRAMS } from '../utils/architectureDiagrams';
import { formatSlideCounter, stepDeckSlide, type Lang } from '../utils/editorialShowcase';
import { ArchitectureDiagram } from './ArchitectureDiagram';

const PROJECT_VISUALS: Record<string, { src: string; altEn: string; altBn: string }> = {
  shonchoy: {
    src: shonchoyDeskImg,
    altEn: 'Shonchoy Bangla retail POS tablet resting on a warm walnut shop counter',
    altBn: 'কাঠের কাউন্টারে সঞ্চয় বাংলা রিটেইল পিওএস ট্যাবলেট ইন্টারফেস',
  },
  'rollers-republic': {
    src: rollersMobileImg,
    altEn: 'Rollers Republic mobile catalog and WhatsApp cash-on-delivery storefront on a matte black smartphone',
    altBn: 'স্মার্টফোনে রোলার্স রিপাবলিক মোবাইল ক্যাটালগ ও WhatsApp অর্ডার স্টোরফ্রন্ট',
  },
  emberfall: {
    src: emberfallArcadeImg,
    altEn: 'EMBERFALL 60fps HTML5 Canvas retro arcade shooter displayed on a studio monitor',
    altBn: 'স্টুডিও মনিটরে EMBERFALL ৬০fps HTML5 Canvas আর্কেড শুটার',
  },
  'hope-theory-labs-site': {
    src: htlPlatformImg,
    altEn: 'Hope Theory Labs website displaying the brass-gold orbital intelligence core on a matte black laptop and studio desk',
    altBn: 'স্টুডিও ডেস্কে ম্যাট ব্ল্যাক ল্যাপটপে Hope Theory Labs ওয়েবসাইটের অরবিটাল ইন্টেলিজেন্স কোর ইন্টারফেস',
  },
};

interface ArtifactDeckProps {
  item: WorkCaseStudy;
  lang: Lang;
  onNavigate: (href: string) => void;
  onPrefetch?: (href: string) => void;
}

export function ArtifactDeck({ item, lang, onNavigate, onPrefetch }: ArtifactDeckProps) {
  const isBn = lang === 'bn';
  const prefersReduced = useReducedMotion();
  const [slideIndex, setSlideIndex] = useState(0);
  const [imgBroken, setImgBroken] = useState(false);

  const diagram = WORK_DIAGRAMS[item.slug];
  const visual = PROJECT_VISUALS[item.slug] ?? PROJECT_VISUALS['hope-theory-labs-site'];
  const totalSlides = 3;

  const slideLabels = isBn
    ? ['ভিজ্যুয়াল আর্টিফ্যাক্ট', 'সিস্টেম ব্লুপ্রিন্ট', 'যাচাইকৃত স্পেক']
    : ['Visual Artifact', 'System Blueprint', 'Build Specs'];

  const handleStep = (delta: number) => {
    setSlideIndex((prev) => stepDeckSlide(prev, delta, totalSlides));
  };

  const handleNav = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <article className="artifact-card">
      <div className="artifact-deck-frame" aria-roledescription="carousel" aria-label={item.title}>
        <div className="artifact-deck-viewport">
          <AnimatePresence mode="wait" initial={false}>
            {slideIndex === 0 && (
              <motion.div
                key="slide-visual"
                className="artifact-slide artifact-slide-media"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.18 }}
              >
                {!imgBroken ? (
                  <img
                    src={visual.src}
                    alt={isBn ? visual.altBn : visual.altEn}
                    className="artifact-slide-img"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setImgBroken(true)}
                  />
                ) : (
                  <div className="artifact-slide-fallback">
                    <span>{item.tag}</span>
                    <strong>{item.title}</strong>
                  </div>
                )}
              </motion.div>
            )}

            {slideIndex === 1 && (
              <motion.div
                key="slide-diagram"
                className="artifact-slide artifact-slide-diagram"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.18 }}
              >
                {diagram ? (
                  <ArchitectureDiagram id={diagram.id} className="artifact-diagram-svg" />
                ) : (
                  <div className="artifact-slide-fallback">
                    <span>{item.discipline}</span>
                    <strong>{item.title}</strong>
                  </div>
                )}
              </motion.div>
            )}

            {slideIndex === 2 && (
              <motion.div
                key="slide-specs"
                className="artifact-slide artifact-slide-specs"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: prefersReduced ? 0 : 0.18 }}
              >
                <p className="artifact-spec-eyebrow">
                  {isBn ? 'কী ডেলিভার করা হয়েছে' : 'Verified build scope'}
                </p>
                <p className="artifact-spec-problem">{item.problem}</p>
                <ul className="artifact-spec-list">
                  {item.deliverables.slice(0, 3).map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="artifact-deck-bar">
          <div className="artifact-deck-status">
            <span className="artifact-deck-counter">{formatSlideCounter(slideIndex, totalSlides)}</span>
            <span className="artifact-deck-label">{slideLabels[slideIndex]}</span>
          </div>
          <div className="artifact-deck-controls">
            <div className="artifact-deck-dots" role="tablist" aria-label={isBn ? 'স্লাইড বেছে নিন' : 'Select artifact view'}>
              {slideLabels.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={idx === slideIndex}
                  aria-label={`${item.title}: ${label}`}
                  className={`artifact-deck-dot${idx === slideIndex ? ' is-active' : ''}`}
                  onClick={() => setSlideIndex(idx)}
                />
              ))}
            </div>
            <button
              type="button"
              className="artifact-step-btn"
              aria-label={isBn ? `${item.title} আগের স্লাইড` : `Previous slide for ${item.title}`}
              onClick={() => handleStep(-1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="artifact-step-btn"
              aria-label={isBn ? `${item.title} পরের স্লাইড` : `Next slide for ${item.title}`}
              onClick={() => handleStep(1)}
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <div className="artifact-card-body">
        <div className="artifact-card-meta">
          <span className="artifact-card-tag">{item.tag}</span>
          <span aria-hidden="true">·</span>
          <span>{item.discipline}</span>
        </div>
        <h3 className="artifact-card-title">
          <a
            href={`/work/${item.slug}`}
            onMouseEnter={() => onPrefetch?.('/work')}
            onFocus={() => onPrefetch?.('/work')}
            onClick={(e) => handleNav(e, `/work/${item.slug}`)}
          >
            {item.title}
          </a>
        </h3>
        <p className="artifact-card-summary">{item.summary}</p>
        <div className="artifact-card-foot">
          <a
            href={`/work/${item.slug}`}
            className="paper-link"
            onMouseEnter={() => onPrefetch?.('/work')}
            onFocus={() => onPrefetch?.('/work')}
            onClick={(e) => handleNav(e, `/work/${item.slug}`)}
          >
            {isBn ? 'কেস স্টাডি পড়ুন' : 'Read case study'} <span aria-hidden="true">›</span>
          </a>
          {item.link && (
            <a
              href={item.link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="paper-quiet-link"
            >
              {item.link.label}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
