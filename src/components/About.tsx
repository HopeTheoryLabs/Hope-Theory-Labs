import { type MouseEvent } from 'react';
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
        <div className="about-studio-split">
          <div className="about-studio-copy">
            <p className="eyebrow">{content.about.eyebrow}</p>
            <Heading id="about-heading">{content.about.heading}</Heading>
            <p>{content.about.text}</p>
          </div>
          <figure className="about-studio-figure">
            <img src="/icon.svg" alt="" width="180" height="180" loading="lazy" />
            <figcaption>Hope Theory Labs · {isBn ? 'ঢাকা' : 'Dhaka'}</figcaption>
          </figure>
        </div>
      </div>

      <div className="subpage-paper-band about-paper-band" data-surface="paper">
        <div className="subpage-paper-inner">
          <div className="subpage-paper-head">
            <div>
              <p className="eyebrow">
                {isBn ? 'স্টুডিওর মূলনীতি ও মানদণ্ড' : 'Operating Principles & Standards'}
              </p>
              <h2>
                {isBn
                  ? 'স্বচ্ছ মালিকানা, সরাসরি ইঞ্জিনিয়ারিং এবং দীর্ঘস্থায়ী সিস্টেম।'
                  : 'Built by engineers who stay accountable after launch.'}
              </h2>
            </div>
            <div className="about-paper-founder">
              <b>{content.about.founder.name}</b>
              <span>{content.about.founder.role}</span>
            </div>
          </div>

          <ol className="about-paper-principles" role="list">
            {content.about.principles.map((principle, idx) => (
              <li key={principle.title} className="about-paper-principle-card">
                <span className="about-paper-index">0{idx + 1}</span>
                <h3>{principle.title}</h3>
                <p>{principle.detail}</p>
              </li>
            ))}
          </ol>

          {onNavigate && (
            <div className="subpage-paper-actions">
              <a href="/contact" className="primary-cta" onClick={(e) => handleNav('/contact', e)}>
                {isBn ? 'কথা শুরু করুন' : 'Start a conversation'}
              </a>
              <a href="/services" className="paper-link" onClick={(e) => handleNav('/services', e)}>
                {isBn ? 'সেবাসমূহ দেখুন' : 'Explore services'} <span aria-hidden="true">›</span>
              </a>
              <a href="/work" className="paper-link" onClick={(e) => handleNav('/work', e)}>
                {isBn ? 'নির্বাচিত কাজ' : 'Selected work'} <span aria-hidden="true">›</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
