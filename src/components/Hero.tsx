import { lazy, Suspense } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useExperienceMode } from './experience/mode';
import { IntelligenceCore } from './IntelligenceCore';
import { useContent, useLang } from './LanguageProvider';
import { WhatsAppCta } from './WhatsAppCta';
import { splitRevealWords, WordReveal } from './WordReveal';

const LabsBackground = lazy(() => import('./LabsBackground'));
const SIGNATURE_EASE = [0.16, 1, 0.3, 1] as const;
const FOLLOW_SPRING = {
  type: 'spring' as const,
  stiffness: 210,
  damping: 24,
  mass: 0.9,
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

  const baseDelay = 0.1;
  const line2Beat = 0.055;
  const stagger = 0.068;
  const followDelay = prefersReduced
    ? 0.06
    : Math.min(0.88, baseDelay + line2Beat + totalWords * stagger * 0.68);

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
                : { y: { ...FOLLOW_SPRING, delay: 0.03 }, opacity: { duration: 0.4, delay: 0.03 } }
            }
          >
            {content.hero.eyebrow}
          </motion.p>
          <h1 id="hero-heading" aria-label={content.hero.heading.replace(' / ', ' ')}>
            <span>
              <WordReveal
                text={line1}
                startIndex={0}
                baseDelay={baseDelay}
                stagger={stagger}
              />
            </span>
            <span className="accent-line">
              <WordReveal
                text={line2}
                startIndex={line1Count}
                baseDelay={baseDelay + line2Beat}
                stagger={stagger}
              />
            </span>
          </h1>
          <motion.p
            className="hero-tagline"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.22, delay: followDelay }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay },
                    opacity: { duration: 0.45, delay: followDelay, ease: SIGNATURE_EASE },
                  }
            }
          >
            {content.hero.tagline}
          </motion.p>
          <motion.p
            className="hero-subheading"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.22, delay: followDelay + 0.04 }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay + 0.08 },
                    opacity: { duration: 0.48, delay: followDelay + 0.08, ease: SIGNATURE_EASE },
                  }
            }
          >
            {content.hero.subheading}
          </motion.p>
          <motion.div
            className="hero-actions"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReduced
                ? { duration: 0.22, delay: followDelay + 0.08 }
                : {
                    y: { ...FOLLOW_SPRING, delay: followDelay + 0.16 },
                    opacity: { duration: 0.48, delay: followDelay + 0.16, ease: SIGNATURE_EASE },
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
