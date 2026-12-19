import { useState, type MouseEvent } from 'react';
import studioWorkspaceImg from '../assets/images/studio_dhaka_workspace_1797711405083.jpg';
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
  const [imgBroken, setImgBroken] = useState(false);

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
            {!imgBroken ? (
              <img
                src={studioWorkspaceImg}
                alt={
                  isBn
                    ? 'ঢাকায় হোপ থিওরি ল্যাবস ইঞ্জিনিয়ারিং স্টুডিওর ওয়ার্কস্পেস'
                    : 'Hope Theory Labs engineering desk in Dhaka with displays and architectural notebooks'
                }
                className="about-studio-img"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgBroken(true)}
              />
            ) : (
              <div className="artifact-slide-fallback" style={{ aspectRatio: '4 / 3' }}>
                <span>HTL · DHAKA</span>
                <strong>Hope Theory Labs</strong>
              </div>
            )}
            <figcaption className="about-studio-caption">
              <span>{isBn ? 'ঢাকা স্টুডিও, বাংলাদেশ' : 'Dhaka Studio, Bangladesh'}</span>
              <span>23.8103° N · 90.4125° E</span>
            </figcaption>
          </figure>
        </div>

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
