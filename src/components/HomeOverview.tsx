import { type MouseEvent } from 'react';
import {
  formatReadTimeLabel,
  getFeaturedOrLatestPosts,
  getPostCategory,
  INITIAL_BLOG_POSTS,
} from '../utils/blogLogic';
import { whatsappFor } from '../content/types';
import { ArtifactDeck } from './ArtifactDeck';
import { CapabilityProofDrawer } from './CapabilityProofDrawer';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { StudioMonogramPlate } from './StudioMonogramPlate';
import { WhatsAppCta } from './WhatsAppCta';


interface HomeOverviewProps {
  onNavigate: (href: string) => void;
  onPrefetch?: (href: string) => void;
}

export function HomeOverview({ onNavigate, onPrefetch }: HomeOverviewProps) {
  const content = useContent();
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const { services, work, about } = content;
  const latestNotes = getFeaturedOrLatestPosts(INITIAL_BLOG_POSTS, 3);
  const proofMetrics = [
    { value: services.pillars.length, label: isBn ? 'সেবা' : 'Service areas' },
    { value: work.cases.length, label: isBn ? 'উদাহরণ' : 'Examples' },
    { value: isBn ? '১৫ মিনিট' : '15 min', label: isBn ? 'পরিচিতি' : 'Introduction' },
    { value: 'UTC+6', label: isBn ? 'ঢাকা' : 'Dhaka' },
  ];
  const studioStandards = [
    { kicker: '01', title: isBn ? 'কাজ' : 'Scope',
      detail: isBn ? 'প্রথমে একটি কাজ বাছুন।' : 'Choose one workflow to review.' },
    { kicker: '02', title: isBn ? 'যাচাই' : 'Review',
      detail: isBn ? 'মানুষ কোন সিদ্ধান্ত নেবে তা ঠিক করুন।' : 'Identify the decisions a person must approve.' },
    { kicker: '03', title: isBn ? 'হস্তান্তর' : 'Handover',
      detail: isBn ? 'অ্যাক্সেস ও সহায়তার শর্ত লিখে নিন।' : 'Agree on account access and support in writing.' },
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
        {/* 1. Core Capabilities — Interactive Hairline Proof Drawer (Enterprise FDE & AI focus) */}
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
                {isBn ? 'মূল্যতালিকা ও ওয়েবসাইট প্যাকেজ' : 'Pricing & website packages'} <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>

          <dl className="studio-proof-strip" aria-label={isBn ? 'স্টুডিও পরিচিতি' : 'Studio overview'}>
            {proofMetrics.map((metric) => (
              <div key={metric.label} className="studio-proof-item">
                <dt>{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
          </dl>

          <CapabilityProofDrawer
            pillars={services.pillars}
            laneLabels={services.laneLabels}
            lang={lang}
            onNavigate={onNavigate}
            onPrefetch={onPrefetch}
          />

          <p className="home-quiet-routing-note">
            {isBn
              ? 'কাস্টম AI সিস্টেমের বদলে ফিক্সড-প্রাইস ওয়েবসাইট প্যাকেজ খুঁজছেন?'
              : 'Looking for a fixed-price Dhaka storefront instead of custom engineering?'}{' '}
            <a
              href="/pricing#website-packages"
              className="cap-drawer-quiet-link"
              onMouseEnter={() => prefetch('/pricing')}
              onFocus={() => prefetch('/pricing')}
              onClick={(e) => handleNav(e, '/pricing#website-packages')}
            >
              {isBn ? 'আলাদা টাকা প্যাকেজ দেখুন ›' : 'View standalone taka packages ›'}
            </a>
          </p>
        </div>
      </div>

      {/* 2. Selected Proof — Warm Editorial Paper Contrast Band with Multi-Slide Artifact Decks */}
      <div className="home-paper-band">
        <div className="home-paper-inner">
          <div className="home-overview-head">
            <div>
              <p className="eyebrow">{work.eyebrow}</p>
              <h2>{work.heading}</h2>
              <p className="home-overview-lead">{work.intro}</p>
            </div>
            <a
              href="/work"
              className="paper-link shrink-0"
              onMouseEnter={() => prefetch('/work')}
              onFocus={() => prefetch('/work')}
              onClick={(e) => handleNav(e, '/work')}
            >
              {isBn
                ? `সব ${work.cases.length}টি কেস স্টাডি দেখুন`
                : `Explore all ${work.cases.length} examples`}{' '}
              <span aria-hidden="true">›</span>
            </a>
          </div>

          <div className="verba-home-spotlight" aria-label={isBn ? 'Verba লাইভ প্রোডাক্ট' : 'Verba live product spotlight'}>
            <div className="verba-home-spotlight-copy">
              <p className="verba-home-spotlight-kicker">
                {isBn ? 'VERBA · লাইভ প্রোডাক্ট · $10 স্টার্টার প্যাক' : 'VERBA · LIVE PRODUCT · $10 STARTER PACK'}
              </p>
              <h3>
                {isBn
                  ? 'হোটেল, ট্যুর ও ভেন্যুর জন্য লাইভ দ্বিমুখী ভয়েস ইন্টারপ্রেটার।'
                  : 'Live two-way voice interpretation for hotels, tours, and venues.'}
              </h3>
              <p>
                {isBn
                  ? '১৯টি ভাষা, ফেস-টু-ফেস কাউন্টার মোড ও ৬৭টি অফলাইন ফ্রেজ—কোনো অ্যাপ ইনস্টল ছাড়াই ব্রাউজারে চলে।'
                  : '19 spoken languages, Face-to-Face Counter Mode, and 67 offline phrases — running directly in the browser.'}
              </p>
            </div>
            <div className="verba-home-spotlight-actions">
              <WhatsAppCta
                href={whatsappFor('Verba hospitality pilot ($10 Starter Pack) and a 5-minute demo')}
                size="sm"
              >
                {isBn ? '৫ মিনিটের Verba ডেমো বুক করুন' : 'Book 5-min Verba demo'}
              </WhatsAppCta>
              <a
                href="/verba"
                className="paper-link"
                onMouseEnter={() => prefetch('/verba')}
                onFocus={() => prefetch('/verba')}
                onClick={(e) => handleNav(e, '/verba')}
              >
                {isBn ? 'Verba বিস্তারিত দেখুন' : 'Explore Verba'} <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>

          <ul className="home-artifact-grid" role="list">
            {work.cases.map((item) => (
              <li key={item.slug}>
                <ArtifactDeck
                  item={item}
                  lang={lang}
                  onNavigate={onNavigate}
                  onPrefetch={onPrefetch}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 3. Studio approach */}
      <div id="dhaka-studio-proof" className="home-overview-inner home-overview-after-paper scene-copy">
        <div className="founder-proof-block">
          <StudioMonogramPlate lang={lang} variant="feature" className="founder-proof-media" />

          <div className="founder-proof-copy">
            <p className="eyebrow">
              {isBn ? 'আমাদের স্টুডিও · ঢাকা' : 'Our studio · Dhaka'}
            </p>
            <h3>{about.heading}</h3>
            <p className="founder-proof-lead">{about.text}</p>

            <div className="founder-signature-row">
              <div>
                <strong className="founder-signature-name">{about.founder.name}</strong>
                <span className="founder-signature-role">{about.founder.role}</span>
              </div>
              <span className="founder-signature-loc">
                {isBn ? 'ঢাকা, বাংলাদেশ · সরাসরি FDE' : 'Dhaka, Bangladesh · Direct FDE'}
              </span>
            </div>

            <dl className="founder-standards-list">
              {studioStandards.map((item) => (
                <div key={item.kicker} className="founder-standard-row">
                  <dt>
                    <span>{item.kicker}</span>
                    <strong>{item.title}</strong>
                  </dt>
                  <dd>{item.detail}</dd>
                </div>
              ))}
            </dl>

            <div className="home-contact-actions">
              <WhatsAppCta href={content.hero.whatsappLink} size="sm">
                {isBn ? 'ইঞ্জিনিয়ারিং স্কোপ নিয়ে কথা বলুন' : 'Discuss an engineering scope'}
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
                {isBn ? 'স্টুডিওর পূর্ণ পরিচিতি' : 'Full studio story'} <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>
        </div>

        {/* 4. Studio Journal Reading Strip */}
        <div className="home-journal-band">
          <div className="home-subhead-row">
            <div>
              <p className="eyebrow">{isBn ? 'স্টুডিও জার্নাল · ইঞ্জিনিয়ারিং নোটস' : 'Studio Journal · Engineering Notes'}</p>
              <h3 className="home-journal-heading">
                {isBn ? 'বাস্তব প্রোডাকশন অভিজ্ঞতা থেকে লেখা নোট।' : 'Field notes on software design in Dhaka.'}
              </h3>
            </div>
            <a
              href="/blog"
              className="text-link shrink-0"
              onMouseEnter={() => prefetch('/blog')}
              onFocus={() => prefetch('/blog')}
              onClick={(e) => handleNav(e, '/blog')}
            >
              {isBn ? 'সব ৫টি লেখা পড়ুন' : 'Read all 5 essays'} <span aria-hidden="true">›</span>
            </a>
          </div>
          <ul className="home-journal-grid" role="list">
            {latestNotes.map((post) => (
              <li key={post.id}>
                <a
                  href="/blog"
                  className="home-journal-item"
                  onMouseEnter={() => prefetch('/blog')}
                  onFocus={() => prefetch('/blog')}
                  onClick={(e) => handleNav(e, '/blog')}
                >
                  <div className="home-card-kicker">
                    <span>{getPostCategory(post)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatReadTimeLabel(post.content)}</span>
                  </div>
                  <h4>{post.title}</h4>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
