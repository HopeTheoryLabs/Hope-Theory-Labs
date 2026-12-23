import { useState, type MouseEvent } from 'react';
import {
  formatReadTimeLabel,
  getFeaturedOrLatestPosts,
  getPostCategory,
  INITIAL_BLOG_POSTS,
} from '../utils/blogLogic';
import { getDhakaTeamStatus } from '../utils/whatsappLauncher';
import { ArtifactDeck } from './ArtifactDeck';
import { CapabilityProofDrawer } from './CapabilityProofDrawer';
import { useContent, useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

const FOUNDER_PORTRAIT_SRC = '/assets/aistudio/Smiling_portrait_with_soft_lighting_23cfe8ae.png';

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
  const [studioImgError, setStudioImgError] = useState(false);
  const dhakaStatus = getDhakaTeamStatus(new Date(), lang);

  const proofMetrics = isBn
    ? [
        { value: '৬টি', label: 'মূল ইঞ্জিনিয়ারিং সেবা' },
        { value: '৫০ / ২৫ / ২৫', label: 'স্বচ্ছ মাইলস্টোন পেমেন্ট' },
        { value: '১০০%', label: 'ক্লায়েন্ট কোড ও ডোমেইন মালিকানা' },
        { value: 'ঢাকা · সরাসরি', label: 'নির্মাতাদের সাথে কাজ, কোনো অ্যাকাউন্ট লেয়ার নয়' },
      ]
    : [
        { value: '06', label: 'Core engineering capabilities' },
        { value: '50 / 25 / 25', label: 'Transparent milestone billing' },
        { value: '100%', label: 'Client code & domain ownership' },
        { value: 'Dhaka · Direct', label: 'Builders in the room, zero account layers' },
      ];

  const studioStandards = isBn
    ? [
        {
          kicker: '০১ · সরাসরি নেতৃত্ব',
          title: 'প্রতিষ্ঠাতা ও সিনিয়র ইঞ্জিনিয়ার সরাসরি ডেলিভারিতে',
          detail: 'যিনি ডিসকভারি ও আর্কিটেকচার ডিজাইন করেন, তিনিই প্রোডাকশন কোড ও হ্যান্ডওভার পরিচালনা করেন।',
        },
        {
          kicker: '০২ · নিরাপদ AI আর্কিটেকচার',
          title: 'প্রোডাকশন গার্ডরেইল ও মানুষের অনুমোদন',
          detail: 'বাস্তব ERP, Workspace ও ডেটাবেসে অটোমেশন যুক্ত হয় স্পষ্ট অডিট লগ এবং হিউম্যান-ইন-দ্য-লুপ নিয়ন্ত্রণসহ।',
        },
        {
          kicker: '০৩ · পূর্ণ মালিকানা ও সময়সীমা',
          title: 'প্রথম দিন থেকেই GitHub, ক্লাউড ও API কী আপনার',
          detail: 'কোনো ভেন্ডর লক-ইন নেই—প্রতিটি প্রজেক্ট স্থির মাইলস্টোন ও BST + গ্লোবাল ওভারল্যাপ সাপোর্টে সম্পন্ন হয়।',
        },
      ]
    : [
        {
          kicker: '01 · Direct technical leadership',
          title: 'Founder-led discovery through production deployment',
          detail: 'The engineers mapping your operational bottlenecks are the same engineers writing, testing, and shipping the code.',
        },
        {
          kicker: '02 · Production AI discipline',
          title: 'Human approval gates on live operational tools',
          detail: 'Automation integrates cleanly with your existing ERP, Google Workspace, and databases—with explicit audit trails.',
        },
        {
          kicker: '03 · Zero lock-in ownership',
          title: '100% client GitHub repos, cloud accounts, and keys',
          detail: 'Fixed milestone scopes (50/25/25) with Dhaka BST responsiveness and clean afternoon overlap for EU and UK teams.',
        },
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
                href="/pricing#scope-builder"
                className="text-link"
                onMouseEnter={() => prefetch('/pricing')}
                onFocus={() => prefetch('/pricing')}
                onClick={(e) => handleNav(e, '/pricing#scope-builder')}
              >
                {isBn ? 'স্কোপ ও বাজেট বিল্ডার' : 'Scope & timeline builder'} <span aria-hidden="true">›</span>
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
                : `Explore all ${work.cases.length} case studies`}{' '}
              <span aria-hidden="true">›</span>
            </a>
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

      {/* 3. Dedicated Founder Credibility & Dhaka Studio Proof Block */}
      <div id="dhaka-studio-proof" className="home-overview-inner home-overview-after-paper scene-copy">
        <div className="founder-proof-block">
          <figure className="founder-proof-media">
            {!studioImgError ? (
              <img
                src={FOUNDER_PORTRAIT_SRC}
                alt={
                  isBn
                    ? 'ফাহাদ ইব্রাহিম — প্রতিষ্ঠাতা, Hope Theory Labs, ঢাকা'
                    : 'Fahad Ibrahim — Founder, Hope Theory Labs, Dhaka'
                }
                className="founder-proof-img"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setStudioImgError(true)}
              />
            ) : (
              <div className="artifact-slide-fallback">
                <span>Dhaka · Engineering Studio</span>
                <strong>Hope Theory Labs</strong>
              </div>
            )}
            <figcaption className="founder-proof-caption">
              <span>{isBn ? 'ফাহাদ ইব্রাহিম · প্রতিষ্ঠাতা (GMT+6)' : 'Fahad Ibrahim · Founder (GMT+6)'}</span>
              <span>{dhakaStatus.statusLabel} · {dhakaStatus.dhakaTimeLabel}</span>
            </figcaption>
          </figure>

          <div className="founder-proof-copy">
            <p className="eyebrow">
              {isBn ? 'প্রতিষ্ঠাতা ও ঢাকা স্টুডিও প্রমাণ' : 'Founder Credibility · Dhaka Engineering Studio'}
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
                {isBn ? 'বাস্তব প্রোডাকশন অভিজ্ঞতা থেকে লেখা নোট।' : 'Field notes from building production software in Dhaka.'}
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
