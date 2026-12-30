import { useState, type MouseEvent } from 'react';
import verbaDeskImg from '../assets/images/verba_hospitality_desk.jpg';
import verbaStudioImg from '../assets/images/work_verba_studio.jpg';
import { whatsappFor } from '../content/types';
import { WORK_DIAGRAMS } from '../utils/architectureDiagrams';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { useLang } from './LanguageProvider';
import { SectionMarker } from './SectionMarker';
import { WhatsAppCta } from './WhatsAppCta';

interface VerbaPageProps {
  onNavigate: (href: string) => void;
}

const HOSPITALITY_SCENARIOS = {
  checkin: {
    tabEn: 'Hotel Front Desk · EN ↔ JA',
    tabBn: 'হোটেল ফ্রন্ট ডেস্ক · EN ↔ JA',
    modeEn: 'Face-to-Face Counter Mode · Polite Register',
    modeBn: 'ফেস-টু-ফেস কাউন্টার মোড · ভদ্র ভাষা',
    speakerA: {
      roleEn: 'Receptionist (English)',
      roleBn: 'রিসেপশনিস্ট (ইংরেজি)',
      text: 'Welcome in. Your room on the fourth floor is ready — breakfast is served from seven to ten.',
    },
    speakerB: {
      roleEn: 'Guest (Japanese · Spoken & Captioned)',
      roleBn: 'অতিথি (জাপানি · ভয়েস ও ক্যাপশন)',
      text: 'ようこそ。4階のお部屋の準備ができております。朝食は午前7時から10時までです。',
      replyEn: 'Guest replies naturally in Japanese; Verba speaks the English response back and shows large captions.',
      replyBn: 'অতিথি স্বাভাবিকভাবে জাপানিতে উত্তর দিলে Verba সঙ্গে সঙ্গে ইংরেজিতে শুনিয়ে দেয় ও বড় ক্যাপশন দেখায়।',
    },
  },
  tour: {
    tabEn: 'Tour Guide · BN ↔ ES',
    tabBn: 'ট্যুর গাইড · BN ↔ ES',
    modeEn: 'Offline Phrasebook + Live Voice · Low-Signal Safe',
    modeBn: 'অফলাইন ফ্রেজবুক + লাইভ ভয়েস · দুর্বল নেটওয়ার্কেও কার্যকর',
    speakerA: {
      roleEn: 'Guide (Bangla)',
      roleBn: 'গাইড (বাংলা)',
      text: 'এই ঐতিহাসিক প্রাঙ্গণটি ১৭শ শতকে তৈরি—আমরা এখানে বিশ মিনিট থাকব, তারপর নদীর ঘাটে যাব।',
    },
    speakerB: {
      roleEn: 'Traveller (Spanish · Spoken & Captioned)',
      roleBn: 'ভ্রমণকারী (স্প্যানিশ · ভয়েস ও ক্যাপশন)',
      text: 'Este patio histórico data del siglo XVII. Estaremos aquí veinte minutos antes de ir al embarcadero.',
      replyEn: 'When mobile signal drops mid-tour, 67 saved offline hospitality & travel phrases stay instantly playable.',
      replyBn: 'ট্যুরের মাঝে মোবাইল নেটওয়ার্ক কমে গেলেও ৬৭টি সেভ করা অফলাইন ফ্রেজবুক তাৎক্ষণিক ব্যবহার করা যায়।',
    },
  },
  dining: {
    tabEn: 'Restaurant & Venue · EN ↔ AR',
    tabBn: 'রেস্টুরেন্ট ও ভেন্যু · EN ↔ AR',
    modeEn: 'Full-Screen Show Card · Arabic RTL Support',
    modeBn: 'ফুল-স্ক্রিন শো কার্ড · আরবি RTL সাপোর্ট',
    speakerA: {
      roleEn: 'Host (English)',
      roleBn: 'হোস্ট (ইংরেজি)',
      text: 'This dish is halal and nut-free. Would you prefer mild or medium spice?',
    },
    speakerB: {
      roleEn: 'Guest (Arabic RTL · Show Card)',
      roleBn: 'অতিথি (আরবি RTL · শো কার্ড)',
      text: 'هذا الطبق حلال وخالٍ من المكسرات. هل تفضل التوابل خفيفة أم متوسطة؟',
      replyEn: 'Flip into Full-Screen Show Card in loud dining rooms so guests read crystal-clear text at arm’s length.',
      replyBn: 'কোলাহলপূর্ণ ডাইনিং রুমে ফুল-স্ক্রিন শো কার্ড চালু করে অতিথিকে স্পষ্ট বড় লেখা দেখানো যায়।',
    },
  },
} as const;

const VERBA_APP_URL = 'https://verba-htl.vercel.app/';
const VERBA_REPO_URL = 'https://github.com/HopeTheoryLabs/Verba-';

export function VerbaPage({ onNavigate }: VerbaPageProps) {
  const { lang } = useLang();
  const isBn = lang === 'bn';
  const [scenarioKey, setScenarioKey] = useState<keyof typeof HOSPITALITY_SCENARIOS>('checkin');
  const scenario = HOSPITALITY_SCENARIOS[scenarioKey];
  const pilotWhatsapp = whatsappFor('Verba hospitality pilot ($10 Starter Pack) and a 5-minute demo');
  const diagram = WORK_DIAGRAMS.verba;

  const handleNav = (href: string, e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <div className="verba-page">
      {/* 1. Hero */}
      <section className="verba-hero border-b border-paper/10" aria-labelledby="verba-hero-heading">
        <SectionMarker index="verba" />
        <div className="verba-hero-grid scene-copy">
          <div className="verba-hero-copy">
            <p className="eyebrow">
              {isBn
                ? 'VERBA · HOPE THEORY LABS প্রোডাক্ট'
                : 'VERBA · A HOPE THEORY LABS PRODUCT'}
            </p>
            <h1 id="verba-hero-heading" className="verba-hero-title">
              {isBn
                ? 'অতিথিরা ভিন্ন ভাষায় কথা বললেও, আপনার সেবায় বাধা থাকবে না।'
                : "Your guests speak different languages. Your service shouldn't."}
            </h1>
            <p className="verba-hero-lead">
              {isBn
                ? 'বাস্তব কথোপকথন। ভাষার কোনো বাধা নয়। Verba হলো হোটেল, গেস্টহাউস, ট্যুর অপারেটর ও রেস্টুরেন্ট টিমের জন্য তৈরি লাইভ ভয়েস ইন্টারপ্রেটার—স্বাভাবিকভাবে কথা বলুন, মুখে বলা অনুবাদ শুনুন ও স্ক্রিনে স্পষ্ট ক্যাপশন দেখুন।'
                : 'Real conversations. No language barriers. Meet Verba — the browser-based live voice interpreter built for hotels, guesthouses, tour operators, and venues serving international guests.'}
            </p>
            <div className="verba-cta-row">
              <a
                href={VERBA_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="primary-cta"
              >
                {isBn ? 'Verba লাইভ ব্যবহার করুন' : 'Open Verba live'}
              </a>
              <WhatsAppCta href={pilotWhatsapp} size="sm">
                {isBn ? '৫ মিনিটের ডেমো ও $10 পাইলট বুক করুন' : 'Book 5-min demo · $10 Starter Pack'}
              </WhatsAppCta>
            </div>
            <dl className="verba-spec-strip" aria-label={isBn ? 'মূল বৈশিষ্ট্য' : 'Verified capabilities'}>
              <div>
                <dt>{isBn ? 'ভাষা' : 'Spoken languages'}</dt>
                <dd>19</dd>
              </div>
              <div>
                <dt>{isBn ? 'ইন্টারফেস ভাষা' : 'UI locales'}</dt>
                <dd>EN · BN · ES · JA · AR</dd>
              </div>
              <div>
                <dt>{isBn ? 'অফলাইন ফ্রেজ' : 'Offline phrases'}</dt>
                <dd>67</dd>
              </div>
              <div>
                <dt>{isBn ? 'স্টার্টার প্যাক' : 'Starter Pack'}</dt>
                <dd>$10</dd>
              </div>
            </dl>
          </div>

          <figure className="verba-hero-media">
            <img
              src={verbaDeskImg}
              alt={
                isBn
                  ? 'হোটেল ফ্রন্ট ডেস্কে রিসেপশনিস্ট ও আন্তর্জাতিক অতিথি Verba লাইভ ভয়েস ইন্টারপ্রেটার ব্যবহার করে কথা বলছেন'
                  : 'Hotel receptionist and international guest conversing naturally across a front desk using Verba on a smartphone'
              }
              width={1200}
              height={900}
              loading="eager"
              decoding="async"
            />
            <figcaption>
              {isBn
                ? 'ফ্রন্ট ডেস্ক, ট্যুর ও ডাইনিংয়ের জন্য ব্রাউজার-ভিত্তিক লাইভ ভয়েস ইন্টারপ্রেটার—কোনো অ্যাপ ইনস্টল ছাড়াই।'
                : 'Browser-based live voice interpretation for front desks, tours, and dining — no app-store friction.'}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 2. Problem & Interactive Hospitality Scenarios */}
      <section className="verba-section border-b border-paper/10" aria-labelledby="verba-flow-heading">
        <div className="verba-inner scene-copy">
          <div className="verba-section-head">
            <div>
              <p className="eyebrow">{isBn ? 'কীভাবে কাজ করে' : 'Built for real hospitality floors'}</p>
              <h2 id="verba-flow-heading">
                {isBn
                  ? 'টাইপিং নয়—স্বাভাবিক কথায় তিন ধাপে অনুবাদ।'
                  : 'Skip awkward typing. Three steps to natural service.'}
              </h2>
            </div>
            <p className="verba-section-note">
              {isBn
                ? 'ফোনে টাইপ করলে চেক-ইন থেমে যায়। Verba-তে ভাষা বাছুন, স্বাভাবিকভাবে বলুন—অতিথি নিজের ভাষায় শুনবেন ও দেখবেন।'
                : 'Typing into phone translators stalls check-in queues. Pick two languages, let each person speak naturally, and let Verba speak and caption both sides.'}
            </p>
          </div>

          <ol className="verba-steps-grid">
            <li>
              <span className="verba-step-num">01</span>
              <h3>{isBn ? 'ভাষা নির্বাচন করুন' : 'Choose the languages'}</h3>
              <p>
                {isBn
                  ? '১৯টি ভাষার যেকোনো জোড়া বেছে নিন—বাংলা, ইংরেজি, জাপানি, স্প্যানিশ, আরবি, ফরাসি, কোরিয়ানসহ আরও অনেক।'
                  : 'Pick any pair across 19 spoken languages including English, Bangla, Japanese, Spanish, Arabic, French, and Korean.'}
              </p>
            </li>
            <li>
              <span className="verba-step-num">02</span>
              <h3>{isBn ? 'স্বাভাবিকভাবে কথা বলুন' : 'Speak naturally'}</h3>
              <p>
                {isBn
                  ? 'অ্যাডাপ্টিভ নয়েজ গেট লবির কোলাহল বাদ দিয়ে শুধু কথার অংশ ধরে—একটানা বা কাউন্টার মোডে।'
                  : 'Adaptive noise-gating and half-duplex echo protection isolate speech in busy lobbies without accidental triggers.'}
              </p>
            </li>
            <li>
              <span className="verba-step-num">03</span>
              <h3>{isBn ? 'ভয়েস ও ক্যাপশন পান' : 'Hear & read instantly'}</h3>
              <p>
                {isBn
                  ? 'Verba জোরে অনুবাদ শোনায়, ফেস-টু-ফেস মোডে দুই দিকেই ক্যাপশন দেখায় এবং প্রয়োজনে বড় শো কার্ড খোলে।'
                  : 'Verba speaks the translation aloud, displays split Face-to-Face captions across the counter, or opens a Full-Screen Show Card.'}
              </p>
            </li>
          </ol>

          {/* Interactive Scenario Explorer */}
          <div className="verba-scenario-bench" aria-label={isBn ? 'হসপিটালিটি নমুনা দৃশ্যপট' : 'Hospitality workflow examples'}>
            <div className="verba-scenario-head">
              <span className="verba-bench-kicker">
                {isBn ? 'হসপিটালিটি ওয়ার্কফ্লো উদাহরণ' : 'Hospitality workflow preview'}
              </span>
              <div className="verba-scenario-tabs" role="tablist" aria-label={isBn ? 'ব্যবহারের ক্ষেত্র বাছুন' : 'Select hospitality scenario'}>
                {(Object.keys(HOSPITALITY_SCENARIOS) as Array<keyof typeof HOSPITALITY_SCENARIOS>).map((key) => {
                  const active = key === scenarioKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`verba-tab-btn${active ? ' is-active' : ''}`}
                      onClick={() => setScenarioKey(key)}
                    >
                      {isBn ? HOSPITALITY_SCENARIOS[key].tabBn : HOSPITALITY_SCENARIOS[key].tabEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="verba-scenario-body" role="tabpanel">
              <p className="verba-mode-pill">
                {isBn ? scenario.modeBn : scenario.modeEn}
              </p>
              <div className="verba-dialogue-grid">
                <div className="verba-dialogue-card">
                  <span className="verba-role">{isBn ? scenario.speakerA.roleBn : scenario.speakerA.roleEn}</span>
                  <p className="verba-quote">{scenario.speakerA.text}</p>
                </div>
                <div className="verba-dialogue-card is-translated" dir={scenarioKey === 'dining' ? 'rtl' : 'ltr'}>
                  <span className="verba-role" dir="ltr">{isBn ? scenario.speakerB.roleBn : scenario.speakerB.roleEn}</span>
                  <p className="verba-quote">{scenario.speakerB.text}</p>
                </div>
              </div>
              <p className="verba-scenario-foot">
                {isBn ? scenario.speakerB.replyBn : scenario.speakerB.replyEn}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Warm Editorial Paper Band — Use Cases & Real Product Capabilities */}
      <section className="subpage-paper-band verba-paper-band" data-surface="paper" aria-labelledby="verba-usecases-heading">
        <div className="subpage-paper-inner">
          <div className="subpage-paper-head">
            <div>
              <p className="eyebrow">{isBn ? 'কাদের জন্য তৈরি' : 'Hospitality & tourism use cases'}</p>
              <h2 id="verba-usecases-heading">
                {isBn
                  ? 'হোটেল, ট্যুর অপারেটর ও আন্তর্জাতিক ভেন্যুর প্রতিদিনের কাজে।'
                  : 'Designed for the moments that shape guest reviews.'}
              </h2>
            </div>
            <div className="subpage-paper-actions">
              <a
                href="/work/verba"
                className="paper-link"
                onClick={(e) => handleNav('/work/verba', e)}
              >
                {isBn ? 'টেকনিক্যাল কেস স্টাডি পড়ুন' : 'Read engineering case study'}{' '}
                <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>

          <div className="verba-paper-split">
            <dl className="verba-usecases-list">
              <div>
                <dt>{isBn ? '০১ · হোটেল ও গেস্টহাউস' : '01 · Hotels & guesthouses'}</dt>
                <dd>
                  {isBn
                    ? 'ফেস-টু-ফেস কাউন্টার মোডে চেক-ইন, রুমের নিয়ম, ব্রেকফাস্ট সময় ও ট্রান্সপোর্ট অনুরোধ সহজে বুঝিয়ে দিন—ভদ্র (Polite) টোন বজায় রেখে।'
                    : 'Welcome international guests at the front desk with split Face-to-Face Counter Mode and Polite register controls for check-in, housekeeping, and airport transfers.'}
                </dd>
              </div>
              <div>
                <dt>{isBn ? '০২ · ট্যুর অপারেটর ও গাইড' : '02 · Tour operators & guides'}</dt>
                <dd>
                  {isBn
                    ? 'গাইডেড ট্যুর, বুকিং ও যাত্রাপথে লাইভ ভয়েস ব্যবহার করুন; নেটওয়ার্ক দুর্বল হলে ৬৭টি সেভ করা অফলাইন ফ্রেজবুক সাথে সাথে কাজ করে।'
                    : 'Keep guides and travellers aligned during pickups, heritage walks, and excursions — backed by 9 offline phrasebook packs (67 everyday expressions) when coverage drops.'}
                </dd>
              </div>
              <div>
                <dt>{isBn ? '০৩ · রেস্টুরেন্ট ও ট্যুরিজম ভেন্যু' : '03 · Restaurants & tourism venues'}</dt>
                <dd>
                  {isBn
                    ? 'খাবারের উপাদান, অ্যালার্জি, হালাল তথ্য ও বিলিং স্পষ্টভাবে জানাতে ফুল-স্ক্রিন শো কার্ড ও বাংলা/আরবি RTL ইন্টারফেস ব্যবহার করুন।'
                    : 'Clarify dietary preferences, spice levels, and venue directions in noisy rooms using Full-Screen Show Card and built-in Bangla and Arabic RTL interfaces.'}
                </dd>
              </div>
            </dl>

            <figure className="verba-studio-figure">
              <img
                src={verbaStudioImg}
                alt={
                  isBn
                    ? 'কাঠের ফ্রন্ট-ডেস্কে স্মার্টফোন ও ট্যাবলেটে Verba লাইভ ইন্টারপ্রেটার ইন্টারফেস'
                    : 'Verba studio console interface running on a smartphone and tablet on a walnut reception desk'
                }
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                {isBn
                  ? 'স্টুডিও-গ্রেড ইন্টারফেস: ৩২-ব্যান্ড লাইভ অডিও মিটার, ফেস-টু-ফেস ডুয়াল ভিউ এবং অফলাইন PWA।'
                  : 'Studio-grade interface: 32-band live audio spectrum, Face-to-Face dual view, and installable offline PWA.'}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 4. Starter Pack Pilot Offer + Engineering Architecture */}
      <section className="verba-section border-b border-paper/10" aria-labelledby="verba-pilot-heading">
        <div className="verba-inner scene-copy">
          <div className="verba-pilot-grid">
            <div className="verba-pilot-card">
              <p className="eyebrow">{isBn ? 'আর্লি বিজনেস পাইলট' : 'Early business pilot'}</p>
              <h2 id="verba-pilot-heading">
                {isBn ? '$10 Starter Pack দিয়ে শুরু করুন।' : 'Start with the $10 Starter Pack.'}
              </h2>
              <p>
                {isBn
                  ? 'বাংলাদেশ ও আন্তর্জাতিক হোটেল, গেস্টহাউস এবং ট্যুর অপারেটরদের জন্য সরাসরি অনবোর্ডিংসহ পাইলট অ্যাক্সেস। নিচে যা থাকছে তা সংক্ষিপ্ত লাইভ ডেমোর পর সক্রিয় করা হয়।'
                  : 'Designed for hotels, guesthouses, and tour operators ready to test Verba at the front desk or on tour — onboarded directly with a 5-minute live walkthrough.'}
              </p>
              <ul className="verba-pilot-list">
                <li>
                  {isBn
                    ? '১২০ মিনিট লাইভ ভয়েস ইন্টারপ্রিটেশন ক্রেডিট (৬০ দিন মেয়াদ)'
                    : '120 live voice interpretation minutes (60-day validity)'}
                </li>
                <li>
                  {isBn
                    ? '১৯টি ভাষা, ৫টি UI ভাষা (EN, BN, ES, JA, AR RTL) ও পলিশড টেক্সট অনুবাদ'
                    : 'All 19 spoken languages, 5 UI locales (EN, BN, ES, JA, AR RTL) & typed translate'}
                </li>
                <li>
                  {isBn
                    ? 'ফেস-টু-ফেস কাউন্টার মোড, ফুল-স্ক্রিন শো কার্ড ও ৬৭টি অফলাইন ফ্রেজবুক'
                    : 'Face-to-Face Counter Mode, Full-Screen Show Card & 67 offline phrases'}
                </li>
                <li>
                  {isBn
                    ? 'আন্তর্জাতিক কার্ডে $10 USD অথবা বাংলাদেশে bKash / ব্যাংক ট্রান্সফারে পেমেন্ট সুবিধা'
                    : '$10 USD internationally, or local Bangladesh payment via bKash / bank transfer confirmed on demo'}
                </li>
              </ul>
              <div className="verba-cta-row">
                <WhatsAppCta href={pilotWhatsapp} size="sm">
                  {isBn ? 'WhatsApp-এ ডেমো ও পাইলট নিন' : 'Request demo & $10 Starter Pack'}
                </WhatsAppCta>
                <a
                  href={VERBA_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  {isBn ? 'verba-htl.vercel.app খুলুন' : 'Explore verba-htl.vercel.app'}{' '}
                  <span aria-hidden="true">›</span>
                </a>
              </div>
            </div>

            <div className="verba-arch-card">
              <p className="eyebrow">{isBn ? 'সিস্টেম আর্কিটেকচার' : 'Engineered by Hope Theory Labs'}</p>
              <h3>{isBn ? 'নিরাপদ, দ্রুত ও যাচাইকৃত।' : 'Built like infrastructure, not a toy demo.'}</h3>
              <p className="verba-arch-copy">
                {isBn
                  ? 'Firebase RS256 অথেন্টিকেশন, ৩০ সেকেন্ডের সিঙ্গেল-ইউজ HMAC-SHA256 WebSocket টিকিট, ইউজার-ভিত্তিক Firestore নিয়ম এবং ১৭১টি অটোমেটেড CI চেকসহ তৈরি।'
                  : 'Secured with Firebase RS256 auth, 30-second single-use HMAC-SHA256 WebSocket tickets, owner-scoped Firestore rules, and 171 automated checks across unit, rules, E2E, and smoke layers.'}
              </p>
              <div className="verba-diagram-frame">
                <ArchitectureDiagram id={diagram.id} className="diagram-preview-svg" />
              </div>
              <div className="verba-arch-links">
                <a href="/work/verba" className="text-link" onClick={(e) => handleNav('/work/verba', e)}>
                  {isBn ? 'পূর্ণ কেস স্টাডি দেখুন' : 'Full technical case study'} <span aria-hidden="true">›</span>
                </a>
                <a href={VERBA_REPO_URL} target="_blank" rel="noopener noreferrer" className="text-link">
                  {isBn ? 'GitHub সোর্স' : 'Source on GitHub'} <span aria-hidden="true">›</span>
                </a>
              </div>
            </div>
          </div>

          <p className="verba-disclaimer" role="note">
            {isBn
              ? 'দায়িত্বশীল ব্যবহারের নোট: Verba Hope Theory Labs-এর তৈরি একটি AI-সহায়িত ভয়েস ইন্টারপ্রেটার। এটি চিকিৎসা, আইনি, জরুরি বা অন্যান্য উচ্চ-ঝুঁকিপূর্ণ পরিস্থিতিতে সার্টিফাইড মানব দোভাষীর বিকল্প নয়।'
              : 'Responsible use notice: Verba is built by Hope Theory Labs. AI-assisted interpretation is not a substitute for certified human interpretation in medical, legal, emergency, or other high-stakes situations.'}
          </p>
        </div>
      </section>
    </div>
  );
}
