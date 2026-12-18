import { lazy, Suspense, useCallback, type MouseEvent } from 'react';
import { motion, useReducedMotion, type Transition } from 'motion/react';
import { useExperienceMode } from './experience/mode';
import { IntelligenceCore } from './IntelligenceCore';
import { useContent, useLang } from './LanguageProvider';
import { WhatsAppCta } from './WhatsAppCta';
import { splitRevealWords } from '../utils/wordReveal';
import { WordReveal } from './WordReveal';

const LabsBackground = lazy(() => import('./LabsBackground'));
const SIGNATURE_EASE = [0.16, 1, 0.3, 1] as const;

const HERO_WORD_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 22,
  mass: 0.58,
  velocity: 3.4,
};

const FOLLOW_SPRING: Transition = {
  type: 'spring',
  stiffness: 360,
  damping: 24,
  mass: 0.64,
};

const SUBTITLE_HOVER_SPRING: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 26,
  mass: 0.45,
};

export function Hero({ onNavigate }: { onNavigate: (href: string) => void }) {
  const content = useContent();
  const { lang } = useLang();
  const mode = useExperienceMode();
  const prefersReduced = useReducedMotion();

  const lines = content.hero.heading.split(' / ');
  const line1 = lines[0] ?? '';
  const line2 = lines[1] ?? '';
  const line1Count = splitRevealWords(line1).length;
  const totalWords = line1Count + splitRevealWords(line2).length;

  const baseDelay = 0.04;
  const line2Beat = 0.05;
  const stagger = 0.044;
  const followDelay = prefersReduced
    ? 0.04
    : Math.min(0.64, baseDelay + line2Beat + totalWords * stagger * 0.62);

  const handleAuraMove = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      if (prefersReduced) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = ((e.clientX - rect.left) / rect.width) * 100;
      const yPct = ((e.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty('--aura-x', `${Math.max(0, Math.min(100, xPct)).toFixed(1)}%`);
      el.style.setProperty('--aura-y', `${Math.max(0, Math.min(100, yPct)).toFixed(1)}%`);
    },
    [prefersReduced],
  );

  const handleAuraLeave = useCallback((e: MouseEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty('--aura-x');
    e.currentTarget.style.removeProperty('--aura-y');
  }, []);

  return (
    <section id="top" className="hero-section" aria-labelledby="hero-heading">
      <div aria-hidden="true" className="hero-fallback" />
      {mode === 'fallback' && (
        <Suspense fallback={null}>
          <LabsBackground />
        </Suspense>
      )}
      <div className="hero-grid hero-grid-html">
        <div key={lang} className="hero-copy scene-copy">
          <motion.p
            className="eyebrow"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.2, ease: SIGNATURE_EASE }
                : {
                    y: { ...FOLLOW_SPRING, delay: 0.02 },
                    opacity: { duration: 0.28, delay: 0.02, ease: SIGNATURE_EASE },
                  }
            }
          >
            {content.hero.eyebrow}
          </motion.p>
          <motion.h1
            id="hero-heading"
            className="hero-headline-aura"
            aria-label={content.hero.heading.replace(' / ', ' ')}
            onMouseMove={handleAuraMove}
            onMouseLeave={handleAuraLeave}
            whileHover={
              prefersReduced
                ? undefined
                : {
                    scale: 1.006,
                    transition: SUBTITLE_HOVER_SPRING,
                  }
            }
          >
            <span className="hero-line-primary">
              <WordReveal
                text={line1}
                startIndex={0}
                baseDelay={baseDelay}
                stagger={stagger}
                spring={HERO_WORD_SPRING}
              />
            </span>
            <span className="accent-line hero-line-accent">
              <WordReveal
                text={line2}
                startIndex={line1Count}
                baseDelay={baseDelay + line2Beat}
                stagger={stagger}
                spring={HERO_WORD_SPRING}
              />
            </span>
          </motion.h1>
          <motion.p
            className="hero-tagline hero-subtitle-aura"
            onMouseMove={handleAuraMove}
            onMouseLeave={handleAuraLeave}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={
              prefersReduced
                ? undefined
                : {
                    x: 2,
                    transition: SUBTITLE_HOVER_SPRING,
                  }
            }
            transition={
              prefersReduced
                ? { duration: 0.2, delay: followDelay }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay },
                    opacity: { duration: 0.34, delay: followDelay, ease: SIGNATURE_EASE },
                  }
            }
          >
            <span className="hero-subtitle-text">{content.hero.tagline}</span>
          </motion.p>
          <motion.p
            className="hero-subheading hero-subtitle-aura"
            onMouseMove={handleAuraMove}
            onMouseLeave={handleAuraLeave}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={
              prefersReduced
                ? undefined
                : {
                    x: 2,
                    transition: SUBTITLE_HOVER_SPRING,
                  }
            }
            transition={
              prefersReduced
                ? { duration: 0.2, delay: followDelay + 0.04 }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay + 0.06 },
                    opacity: { duration: 0.36, delay: followDelay + 0.06, ease: SIGNATURE_EASE },
                  }
            }
          >
            <span className="hero-subtitle-text">{content.hero.subheading}</span>
          </motion.p>
          <motion.div
            className="hero-actions"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.2, delay: followDelay + 0.08 }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay + 0.12 },
                    opacity: { duration: 0.36, delay: followDelay + 0.12, ease: SIGNATURE_EASE },
                  }
            }
          >
            <WhatsAppCta href={content.hero.whatsappLink} className="magnetic-cta">
              {content.hero.primaryCta}
            </WhatsAppCta>
            <a
              className="text-link"
              href={content.hero.secondaryHref}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(content.hero.secondaryHref);
              }}
            >
              {content.hero.secondaryCta} <span aria-hidden="true">›</span>
            </a>
          </motion.div>
        </div>
        {mode !== 'webgl' && (
          <div className="hero-visual hero-visual-static">
            <span className="sr-only">{content.hero.coreDescription}</span>
            <IntelligenceCore />
          </div>
        )}
      </div>
      <div className="hero-index" aria-hidden="true">
        <span>HTL / 001</span>
        <span>Dhaka · Bangladesh</span>
      </div>
    </section>
  );
}
