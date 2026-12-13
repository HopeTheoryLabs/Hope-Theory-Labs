import { lazy, Suspense } from 'react';
import { motion, useReducedMotion, type Transition } from 'motion/react';
import { useExperienceMode } from './experience/mode';
import { IntelligenceCore } from './IntelligenceCore';
import { useContent, useLang } from './LanguageProvider';
import { WhatsAppCta } from './WhatsAppCta';
import { splitRevealWords, WordReveal } from './WordReveal';

const LabsBackground = lazy(() => import('./LabsBackground'));
const SIGNATURE_EASE = [0.16, 1, 0.3, 1] as const;

export const HERO_WORD_SPRING: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 20,
  mass: 0.72,
  velocity: 2.2,
};

const FOLLOW_SPRING: Transition = {
  type: 'spring',
  stiffness: 270,
  damping: 22,
  mass: 0.78,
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

  const baseDelay = 0.06;
  const line2Beat = 0.045;
  const stagger = 0.056;
  const followDelay = prefersReduced
    ? 0.05
    : Math.min(0.76, baseDelay + line2Beat + totalWords * stagger * 0.65);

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
                    opacity: { duration: 0.34, delay: 0.02, ease: SIGNATURE_EASE },
                  }
            }
          >
            {content.hero.eyebrow}
          </motion.p>
          <h1
            id="hero-heading"
            className="hero-headline-aura"
            aria-label={content.hero.heading.replace(' / ', ' ')}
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
          </h1>
          <motion.p
            className="hero-tagline hero-subtitle-aura"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.22, delay: followDelay }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay },
                    opacity: { duration: 0.4, delay: followDelay, ease: SIGNATURE_EASE },
                  }
            }
          >
            <span className="hero-subtitle-text">{content.hero.tagline}</span>
          </motion.p>
          <motion.p
            className="hero-subheading hero-subtitle-aura"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.22, delay: followDelay + 0.04 }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay + 0.07 },
                    opacity: { duration: 0.42, delay: followDelay + 0.07, ease: SIGNATURE_EASE },
                  }
            }
          >
            <span className="hero-subtitle-text">{content.hero.subheading}</span>
          </motion.p>
          <motion.div
            className="hero-actions"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.22, delay: followDelay + 0.08 }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay + 0.14 },
                    opacity: { duration: 0.42, delay: followDelay + 0.14, ease: SIGNATURE_EASE },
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
