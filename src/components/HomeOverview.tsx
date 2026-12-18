import type { MouseEvent } from 'react';
import { formatReadTimeLabel, getFeaturedOrLatestPosts, getPostCategory, INITIAL_BLOG_POSTS } from '../utils/blogLogic';
import { handleCardGlowLeave, handleCardGlowMove } from '../utils/cardGlow';
import { CapabilityMicroDiagram } from './CapabilityMicroDiagram';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

interface HomeOverviewProps {
  onNavigate: (href: string) => void;
  onPrefetch?: (href: string) => void;
}

export function HomeOverview({ onNavigate, onPrefetch }: HomeOverviewProps) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { services, work, about, contact } = content;
  const latestNotes = getFeaturedOrLatestPosts(INITIAL_BLOG_POSTS, 3);

  const proofMetrics = isBn
    ? [
        { value: '৬টি', label: 'মূল ইঞ্জিনিয়ারিং সেবা' },
        { value: '৫০ / ২৫ / ২৫', label: 'স্বচ্ছ মাইলস্টোন পেমেন্ট' },
        { value: '১০০%', label: 'ক্লায়েন্ট কোড ও ডোমেইন মালিকানা' },
        { value: 'ঢাকা · সরাসরি', label: 'ইঞ্জিনিয়ারদের সাথে কাজ, কোনো মধ্যস্বত্বভোগী নয়' },
      ]
    : [
        { value: '06', label: 'Core engineering capabilities' },
        { value: '50 / 25 / 25', label: 'Transparent milestone billing' },
        { value: '100%', label: 'Client code & domain ownership' },
        { value: 'Dhaka · Direct', label: 'Builders in the room, zero account layers' },
      ];

  const handleNav = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  const prefetch = (href: string) => onPrefetch?.(href);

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
                onMouseEnter={() => prefetch('/services')}
                onFocus={() => prefetch('/services')}
                onClick={(e) => handleNav(e, '/services')}
              >
                {isBn ? 'সম্পূর্ণ সেবার বিবরণ' : 'Full services breakdown'} <span aria-hidden="true">›</span>
              </a>
              <a
                href="/pricing"
                className="text-link"
                onMouseEnter={() => prefetch('/pricing')}
                onFocus={() => prefetch('/pricing')}
                onClick={(e) => handleNav(e, '/pricing')}
              >
                {isBn ? 'প্যাকেজ ও মূল্য' : 'Packages & pricing'} <span aria-hidden="true">›</span>
              </a>
              <a
                href="#roi-calculator"
                className="text-link"
                onClick={(e) => handleNav(e, '#roi-calculator')}
              >
                {isBn ? 'AI ROI হিসাব করুন' : 'Estimate AI ROI'} <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>

          <dl className="studio-proof-strip" aria-label={isBn ? 'স্টুডিওর মূল নিশ্চয়তা' : 'Studio guarantees'}>
            {proofMetrics.map((metric) => (
              <div key={metric.label} className="studio-proof-item">
                <dt>{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
          </dl>

          <ol className="home-pillars-grid" role="list">
            {services.pillars.map((pillar, idx) => (
              <li key={pillar.slug} className="home-pillar-card">
                <a
                  href={`/services#${pillar.slug}`}
                  className="home-pillar-link"
                  data-cursor="OPEN"
                  onMouseEnter={() => prefetch('/services')}
                  onFocus={() => prefetch('/services')}
                  onPointerMove={handleCardGlowMove}
                  onPointerLeave={handleCardGlowLeave}
                  onClick={(e) => handleNav(e, `/services#${pillar.slug}`)}
                >
                  <div className="home-card-kicker">
                    <span className="home-card-index">0{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{services.laneLabels[pillar.lane]}</span>
                  </div>
                  <div className="cap-diagram-wrap">
                    <CapabilityMicroDiagram slug={pillar.slug} />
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
              href="/pricing#website-packages"
              className="text-link shrink-0"
              onMouseEnter={() => prefetch('/pricing')}
              onFocus={() => prefetch('/pricing')}
              onClick={(e) => handleNav(e, '/pricing#website-packages')}
            >
              {isBn ? 'টাকা প্যাকেজ তুলনা করুন' : 'Compare taka packages'} <span aria-hidden="true">›</span>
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
            <a
              href="/work"
              className="text-link shrink-0"
              onMouseEnter={() => prefetch('/work')}
              onFocus={() => prefetch('/work')}
              onClick={(e) => handleNav(e, '/work')}
            >
              {isBn
                ? `সব ${work.cases.length}টি কেস স্টাডি দেখুন`
                : `Explore all ${work.cases.length} case studies`}{' '}
              <span aria-hidden="true">›</span>
            </a>
          </div>

          <ul className="home-work-grid" role="list">
            {work.cases.map((item) => (
              <li key={item.slug}>
                <a
                  href={`/work/${item.slug}`}
                  className="home-work-card"
                  data-cursor="OPEN"
                  onMouseEnter={() => prefetch('/work')}
                  onFocus={() => prefetch('/work')}
                  onPointerMove={handleCardGlowMove}
                  onPointerLeave={handleCardGlowLeave}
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
                    {isBn ? 'কেস স্টাডি পড়ুন' : 'Read case study'} <span aria-hidden="true">›</span>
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
              <p className="eyebrow">{isBn ? 'স্টুডিও জার্নাল' : 'Studio Journal'}</p>
              <a
                href="/blog"
                className="text-link"
                onMouseEnter={() => prefetch('/blog')}
                onFocus={() => prefetch('/blog')}
                onClick={(e) => handleNav(e, '/blog')}
              >
                {isBn ? 'সব ৫টি লেখা' : 'All 5 essays'} <span aria-hidden="true">›</span>
              </a>
            </div>
            <ul className="home-journal-list" role="list">
              {latestNotes.map((post) => (
                <li key={post.id}>
                  <a
                    href="/blog"
                    className="home-journal-item"
                    onMouseEnter={() => prefetch('/blog')}
                    onFocus={() => prefetch('/blog')}
                    onPointerMove={handleCardGlowMove}
                    onPointerLeave={handleCardGlowLeave}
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

          <aside className="home-contact-panel" aria-label={isBn ? 'স্টুডিও যোগাযোগ' : 'Studio contact'}>
            <p className="eyebrow">
              {about.eyebrow} · {isBn ? 'ঢাকা, বাংলাদেশ' : 'Dhaka, Bangladesh'}
            </p>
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
                onMouseEnter={() => prefetch('/contact')}
                onFocus={() => prefetch('/contact')}
                onClick={(e) => handleNav(e, '/contact')}
              >
                {isBn ? 'প্রজেক্ট ব্রিফ ফর্ম' : 'Project brief form'} <span aria-hidden="true">›</span>
              </a>
              <a
                href="/about"
                className="text-link"
                onMouseEnter={() => prefetch('/about')}
                onFocus={() => prefetch('/about')}
                onClick={(e) => handleNav(e, '/about')}
              >
                {isBn ? 'স্টুডিও সম্পর্কে' : 'About the studio'} <span aria-hidden="true">›</span>
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
