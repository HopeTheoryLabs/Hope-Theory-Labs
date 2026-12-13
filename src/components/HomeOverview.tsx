import type { MouseEvent } from 'react';
import { formatReadTimeLabel, getFeaturedOrLatestPosts, getPostCategory, INITIAL_BLOG_POSTS } from '../utils/blogLogic';
import { useContent } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

interface HomeOverviewProps {
  onNavigate: (href: string) => void;
}

export function HomeOverview({ onNavigate }: HomeOverviewProps) {
  const content = useContent();
  const { services, work, about, contact } = content;
  const latestNotes = getFeaturedOrLatestPosts(INITIAL_BLOG_POSTS, 3);

  const handleNav = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <section
      id="studio-overview"
      className="home-overview-section border-b border-paper/10"
      aria-labelledby="home-capabilities-heading"
    >
      <SectionMarker index="006" />
      <div className="home-overview-inner scene-copy">
        {/* 1. Core Capabilities Snapshot */}
        <div className="home-overview-block">
          <div className="home-overview-head">
            <div>
              <p className="eyebrow">{services.eyebrow}</p>
              <h2 id="home-capabilities-heading">{services.heading}</h2>
              <p className="home-overview-lead">{services.intro}</p>
            </div>
            <div className="home-overview-links">
              <a
                href="/services"
                className="text-link"
                onClick={(e) => handleNav(e, '/services')}
              >
                Full services breakdown <span aria-hidden="true">›</span>
              </a>
              <a
                href="/pricing"
                className="text-link"
                onClick={(e) => handleNav(e, '/pricing')}
              >
                Packages &amp; pricing <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>

          <ol className="home-pillars-grid" role="list">
            {services.pillars.map((pillar, idx) => (
              <li key={pillar.slug} className="home-pillar-card">
                <a
                  href={`/services#${pillar.slug}`}
                  className="home-pillar-link"
                  onClick={(e) => handleNav(e, '/services')}
                >
                  <div className="home-card-kicker">
                    <span className="home-card-index">0{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{services.laneLabels[pillar.lane]}</span>
                  </div>
                  <h3>{pillar.title}</h3>
                  <p>{pillar.summary}</p>
                </a>
              </li>
            ))}
          </ol>

          <div className="home-packages-bar">
            <div>
              <p className="home-card-kicker">
                <span>{services.packages.label}</span>
              </p>
              <p className="home-packages-text">
                <strong>{services.packages.title}:</strong> {services.packages.description}
              </p>
            </div>
            <a
              href="/pricing"
              className="text-link shrink-0"
              onClick={(e) => handleNav(e, '/pricing')}
            >
              Compare taka packages <span aria-hidden="true">›</span>
            </a>
          </div>
        </div>

        {/* 2. Selected Proof Highlights */}
        <div className="home-overview-block">
          <div className="home-overview-head">
            <div>
              <p className="eyebrow">{work.eyebrow}</p>
              <h2>{work.heading}</h2>
              <p className="home-overview-lead">{work.intro}</p>
            </div>
            <a href="/work" className="text-link shrink-0" onClick={(e) => handleNav(e, '/work')}>
              Explore all {work.cases.length} case studies <span aria-hidden="true">›</span>
            </a>
          </div>

          <ul className="home-work-grid" role="list">
            {work.cases.map((item) => (
              <li key={item.slug}>
                <a
                  href={`/work/${item.slug}`}
                  className="home-work-card"
                  onClick={(e) => handleNav(e, `/work/${item.slug}`)}
                >
                  <div className="home-card-kicker">
                    <span className="home-card-status">{item.tag}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.discipline}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.summary}</p>
                  <span className="home-card-cta">
                    Read case study <span aria-hidden="true">›</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* 3. Studio Journal Highlights & Direct Contact */}
        <div className="home-overview-split">
          <div className="home-journal-preview">
            <div className="home-subhead-row">
              <p className="eyebrow">Studio Journal</p>
              <a href="/blog" className="text-link" onClick={(e) => handleNav(e, '/blog')}>
                All 5 essays <span aria-hidden="true">›</span>
              </a>
            </div>
            <ul className="home-journal-list" role="list">
              {latestNotes.map((post) => (
                <li key={post.id}>
                  <a
                    href="/blog"
                    className="home-journal-item"
                    onClick={(e) => handleNav(e, '/blog')}
                  >
                    <div className="home-card-kicker">
                      <span>{getPostCategory(post)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatReadTimeLabel(post.content)}</span>
                    </div>
                    <h3>{post.title}</h3>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <aside className="home-contact-panel" aria-label="Studio contact">
            <p className="eyebrow">{about.eyebrow} · Dhaka, Bangladesh</p>
            <h3>{about.heading}</h3>
            <p className="home-contact-summary">{about.text}</p>
            <p className="home-founder-line">
              <strong>{about.founder.name}</strong> — {about.founder.role}
            </p>
            <div className="home-contact-actions">
              <WhatsAppCta href={content.hero.whatsappLink} size="sm">
                {contact.whatsappCta}
              </WhatsAppCta>
              <a
                href="/contact"
                className="text-link"
                onClick={(e) => handleNav(e, '/contact')}
              >
                Project brief form <span aria-hidden="true">›</span>
              </a>
              <a href="/about" className="text-link" onClick={(e) => handleNav(e, '/about')}>
                About the studio <span aria-hidden="true">›</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
