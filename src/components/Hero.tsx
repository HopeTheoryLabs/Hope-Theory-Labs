import { lazy, Suspense } from 'react';
import { useExperienceMode } from './experience/mode';
import { IntelligenceCore } from './IntelligenceCore';
import { useContent, useLang } from './LanguageProvider';
import { WhatsAppCta } from './WhatsAppCta';
import { splitRevealWords } from '../utils/wordReveal';
import { WordReveal } from './WordReveal';

const LabsBackground = lazy(() => import('./LabsBackground'));

export function Hero({ onNavigate }: { onNavigate: (href: string) => void }) {
  const content = useContent();
  const { lang } = useLang();
  const mode = useExperienceMode();

  const lines = content.hero.heading.split(' / ');
  const line1 = lines[0] ?? '';
  const line2 = lines[1] ?? '';
  const line1Count = splitRevealWords(line1).length;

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
          <p className="eyebrow hero-fade-in">
            {content.hero.eyebrow}
          </p>
          <h1
            id="hero-heading"
            className="hero-headline"
            aria-label={content.hero.heading.replace(' / ', ' ')}
          >
            <span className="hero-line-primary">
              <WordReveal text={line1} startIndex={0} baseDelay={0.02} stagger={0.03} />
            </span>
            <span className="accent-line hero-line-accent">
              <WordReveal text={line2} startIndex={line1Count} baseDelay={0.06} stagger={0.03} />
            </span>
          </h1>
          <p className="hero-tagline hero-fade-in">
            {content.hero.tagline}
          </p>
          <p className="hero-subheading hero-fade-in">
            {content.hero.subheading}
          </p>
          <div className="hero-actions hero-fade-in">
            <WhatsAppCta href={content.hero.whatsappLink}>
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
          </div>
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
