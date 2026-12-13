import type { MouseEvent } from 'react';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';

interface AboutProps {
  isPageHeading?: boolean;
  onNavigate?: (href: string) => void;
}

export function About({ isPageHeading = false, onNavigate }: AboutProps) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const Heading = isPageHeading ? 'h1' : 'h2';

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id="about"
      className="about-section about-section-html border-b border-paper/10"
      aria-labelledby="about-heading"
    >
      <SectionMarker index={isPageHeading ? 'about' : '008'} />
      <div className="about-inner scene-copy">
        <p className="eyebrow">{content.about.eyebrow}</p>
        <Heading id="about-heading">{content.about.heading}</Heading>
        <p>{content.about.text}</p>

        <ol className="about-principles" role="list">
          {content.about.principles.map((principle, idx) => (
            <li key={principle.title} className="about-principle-card">
              <span className="home-card-index">0{idx + 1}</span>
              <h3>{principle.title}</h3>
              <p>{principle.detail}</p>
            </li>
          ))}
        </ol>

        <ul className="about-founder" role="list">
          <li>
            <b>{content.about.founder.name}</b>
            <span>{content.about.founder.role}</span>
          </li>
        </ul>

        {onNavigate && (
          <div className="about-actions">
            <a href="/services" className="text-link" onClick={(e) => handleNav('/services', e)}>
              {isBn ? 'সেবাসমূহ দেখুন' : 'Explore services'} <span aria-hidden="true">›</span>
            </a>
            <a href="/work" className="text-link" onClick={(e) => handleNav('/work', e)}>
              {isBn ? 'নির্বাচিত কাজ' : 'Selected work'} <span aria-hidden="true">›</span>
            </a>
            <a href="/contact" className="text-link" onClick={(e) => handleNav('/contact', e)}>
              {isBn ? 'কথা শুরু করুন' : 'Start a conversation'} <span aria-hidden="true">›</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
