export type Lang = 'en' | 'bn';
export type WorkLensId = 'client' | 'architecture' | 'impact';

export interface CapabilityProofMeta {
  timeline: string;
  deliverable: string;
  proofLabel: string;
}

export interface WorkLensTab {
  id: WorkLensId;
  label: string;
}

export interface WorkLensContent {
  headline: string;
  summary: string;
  points: string[];
  specLabel: string;
  specValue: string;
}

const CAPABILITY_META_EN: Record<string, CapabilityProofMeta> = {
  'forward-deployed-engineering': {
    timeline: '2–6 weeks · Scoped per workflow',
    deliverable: 'Workflow map, working prototype on live tools & production handoff',
    proofLabel: 'Embedded with operators',
  },
  'custom-software': {
    timeline: '3–10 weeks · Milestone-based',
    deliverable: 'Typed web/mobile product, authenticated APIs & client-owned repository',
    proofLabel: '100% client ownership',
  },
  'ai-integration': {
    timeline: '2–5 weeks · Scoped after discovery',
    deliverable: 'Source-grounded AI pipeline with human approval gates & evals',
    proofLabel: 'Human-in-the-loop controls',
  },
  'enterprise-systems-data': {
    timeline: '4–8 weeks · Phased rollout',
    deliverable: 'Idempotent CRM/ERP connectors, unified schema & operational dashboard',
    proofLabel: 'Zero rip-and-replace',
  },
  'ai-audit': {
    timeline: '1–2 weeks · Standalone discovery',
    deliverable: 'Workflow friction map, data readiness check & ranked build roadmap',
    proofLabel: 'Clear go / no-go clarity',
  },
  'managed-engineering': {
    timeline: 'Monthly · Written support scope',
    deliverable: 'Production monitoring, bug triage & steady scoped feature iterations',
    proofLabel: 'Named engineers on call',
  },
};

const CAPABILITY_META_BN: Record<string, CapabilityProofMeta> = {
  'forward-deployed-engineering': {
    timeline: '২–৬ সপ্তাহ · ওয়ার্কফ্লো অনুযায়ী স্কোপ',
    deliverable: 'ওয়ার্কফ্লো ম্যাপ, লাইভ টুলে প্রোটোটাইপ ও প্রোডাকশন হ্যান্ডঅফ',
    proofLabel: 'অপারেশন টিমের সাথে সরাসরি কাজ',
  },
  'custom-software': {
    timeline: '৩–১০ সপ্তাহ · মাইলস্টোন ভিত্তিক',
    deliverable: 'ওয়েব/মোবাইল অ্যাপ, সুরক্ষিত API ও সম্পূর্ণ ক্লায়েন্ট মালিকানাধীন কোড',
    proofLabel: '১০০% ক্লায়েন্ট মালিকানা',
  },
  'ai-integration': {
    timeline: '২–৫ সপ্তাহ · ডিসকভারির পর স্কোপ',
    deliverable: 'নিজস্ব ডেটাভিত্তিক AI পাইপলাইন, হিউম্যান অ্যাপ্রুভাল ও ইভ্যালুয়েশন',
    proofLabel: 'হিউম্যান-ইন-দ্য-লুপ নিয়ন্ত্রণ',
  },
  'enterprise-systems-data': {
    timeline: '৪–৮ সপ্তাহ · ধাপে ধাপে রোলআউট',
    deliverable: 'CRM/ERP কানেক্টর, ইউনিফায়েড ডেটা মডেল ও অপারেশনাল ড্যাশবোর্ড',
    proofLabel: 'পুরনো সিস্টেম না বদলেই সংযোগ',
  },
  'ai-audit': {
    timeline: '১–২ সপ্তাহ · স্বতন্ত্র ডিসকভারি',
    deliverable: 'ওয়ার্কফ্লো বিশ্লেষণ, ডেটা প্রস্তুতি যাচাই ও অগ্রাধিকারভিত্তিক রোডম্যাপ',
    proofLabel: 'স্পষ্ট সিদ্ধান্ত ও রোডম্যাপ',
  },
  'managed-engineering': {
    timeline: 'মাসিক · লিখিত সাপোর্ট স্কোপ',
    deliverable: 'প্রোডাকশন মনিটরিং, বাগ ফিক্স ও নিয়মিত স্কোপভিত্তিক উন্নয়ন',
    proofLabel: 'নির্দিষ্ট ইঞ্জিনিয়ারিং টিম',
  },
};

export function getCapabilityProofMeta(slug: string, lang: Lang): CapabilityProofMeta {
  const table = lang === 'bn' ? CAPABILITY_META_BN : CAPABILITY_META_EN;
  return table[slug] ?? table['forward-deployed-engineering'];
}

export function getWorkLensTabs(lang: Lang): WorkLensTab[] {
  if (lang === 'bn') {
    return [
      { id: 'client', label: 'ক্লায়েন্ট ভিউ' },
      { id: 'architecture', label: 'আর্কিটেকচার' },
      { id: 'impact', label: 'বাস্তব প্রভাব' },
    ];
  }
  return [
    { id: 'client', label: 'Client View' },
    { id: 'architecture', label: 'Architecture' },
    { id: 'impact', label: 'Impact' },
  ];
}

const WORK_LENS_EN: Record<string, Record<WorkLensId, WorkLensContent>> = {
  shonchoy: {
    client: {
      headline: 'Built for the Dhaka counter, not a Silicon Valley spreadsheet',
      summary:
        'Shop owners log walk-in cash sales, partial baki dues, and low-stock refills in Bangla from any phone or counter tablet in seconds.',
      points: [
        'Single tap records sale, receipt, and remaining customer due together',
        'Bangla-first labels designed for fast counter shifts without training manuals',
        'End-of-day cash tally aligns strictly with Asia/Dhaka business hours',
      ],
      specLabel: 'Primary interface',
      specValue: 'Bangla POS & Baki Ledger',
    },
    architecture: {
      headline: 'Atomic stock-and-ledger writes with Asia/Dhaka day-end close',
      summary:
        'Each checkout runs inside a single transactional boundary so inventory counts and customer due balances never drift out of sync.',
      points: [
        'Atomic sale transaction: receipt issuance + stock decrement + due ledger update',
        'Timezone-locked Asia/Dhaka daily close rollover for clean reconciliation',
        'Lightweight web client engineered to stay responsive on mid-range Android devices',
      ],
      specLabel: 'System pattern',
      specValue: 'Transactional POS + Ledger',
    },
    impact: {
      headline: 'Replaces notebook guesswork with verifiable daily close figures',
      summary:
        'Demonstrates how bespoke operational software removes nightly manual tallying and prevents untracked credit leakage for independent retailers.',
      points: [
        'Eliminates duplicate entry between stock register and customer baki khata',
        'Gives shop owners an immediate view of cash in drawer vs. outstanding dues',
        'Live interactive demo available directly on this case page',
      ],
      specLabel: 'Status',
      specValue: 'In-house product · Interactive demo',
    },
  },
  'rollers-republic': {
    client: {
      headline: 'Zero-login mobile catalog built for how Dhaka shoppers actually buy',
      summary:
        'Customers browse products on mobile, assemble a basket without account walls, and confirm cash-on-delivery orders straight in WhatsApp.',
      points: [
        'No password creation, card gateways, or multi-step checkout drop-off',
        'Every tap appends item quantities into a clean, pre-formatted WhatsApp order',
        'Store staff receive structured order details ready for rider dispatch',
      ],
      specLabel: 'Buying flow',
      specValue: 'Mobile Catalog → WhatsApp COD',
    },
    architecture: {
      headline: 'Static-fast catalog with deterministic client-side order serialization',
      summary:
        'Delivers sub-second mobile page loads by keeping catalog browsing and cart state lightweight in the browser, compiling directly to a validated WhatsApp URI.',
      points: [
        'Zero-bloat static storefront tuned for 4G mobile connections',
        'Deterministic cart encoder formats item counts and delivery prompts cleanly',
        'Client-owned domain and deployment with zero monthly SaaS platform tax',
      ],
      specLabel: 'System pattern',
      specValue: 'Mobile-first SPA + WhatsApp Link',
    },
    impact: {
      headline: 'Turns casual social-media traffic into clean, dispatch-ready orders',
      summary:
        'Replaces chaotic DM back-and-forth ("price koto?") with a structured storefront that respects cash-on-delivery buying habits.',
      points: [
        'Cuts manual order-typing errors in WhatsApp threads',
        'Works cleanly on budget Android phones without heavy scripts',
        'Serves as the blueprint behind our fixed-price taka storefront packages',
      ],
      specLabel: 'Status',
      specValue: 'Live client storefront',
    },
  },
  emberfall: {
    client: {
      headline: 'Instant-load arcade action with zero app-store friction',
      summary:
        'Open the link, press start, and play a crisp 60fps retro arcade shooter in any desktop or mobile browser—even offline after the first visit.',
      points: [
        'Responsive touch and keyboard controls out of the box',
        'Custom synthesized arcade sound effects with zero external audio downloads',
        'Installable to home screen as a standalone Progressive Web App',
      ],
      specLabel: 'Player experience',
      specValue: '60fps Browser & Offline PWA',
    },
    architecture: {
      headline: 'Fixed-timestep Canvas engine + procedural Web Audio synthesis',
      summary:
        'Built without heavy third-party game frameworks to prove disciplined frame budgeting, clean collision math, and deterministic physics.',
      points: [
        'Fixed-timestep simulation loop prevents frame-rate-dependent physics drift',
        'Procedural Web Audio oscillators generate SFX dynamically at zero KB asset cost',
        'Service Worker pre-caches engine assets for true offline playability',
      ],
      specLabel: 'System pattern',
      specValue: 'HTML5 Canvas + Web Audio + SW',
    },
    impact: {
      headline: 'Proof of raw front-end performance and systems discipline',
      summary:
        'Shows our engineering team can build real-time interactive engines from scratch—the same frame-budget discipline we bring to data-heavy business UIs.',
      points: [
        'Consistent 60fps performance across desktop and mobile browsers',
        'Tiny bundle footprint with immediate first-frame interactivity',
        'Playable live directly in the browser today',
      ],
      specLabel: 'Status',
      specValue: 'Playable studio build',
    },
  },
  'hope-theory-labs-site': {
    client: {
      headline: 'An interactive studio platform that proves craft instead of claiming it',
      summary:
        'Combines bilingual English/Bangla storytelling, live interactive tools (AI ROI Calculator, Workflow Sandbox, Scope Builder), and honest case studies.',
      points: [
        'Every claim is paired with an interactive proof or clear written boundary',
        'Seamless English and Bangla switching with native Hind Siliguri typography',
        'Direct WhatsApp and structured project brief intake with zero friction',
      ],
      specLabel: 'Platform role',
      specValue: 'Bilingual Studio Platform',
    },
    architecture: {
      headline: 'Progressive Three.js WebGL + React SPA + Express API & Firestore',
      summary:
        'Pairs a GPU-aware Three.js narrative scene with a clean static fallback, lazy-loaded route bundles, Express API endpoints, and hardened Firestore persistence.',
      points: [
        'Route-level code splitting keeps initial JS payload fast on mobile networks',
        'Reduced-motion and no-WebGL graceful fallback built into the core shell',
        'Automated invariant checks validate tokens, SEO routes, and rules on every build',
      ],
      specLabel: 'System pattern',
      specValue: 'React + Vite + Three.js + Express',
    },
    impact: {
      headline: 'Turns visitor curiosity into qualified, context-rich project briefs',
      summary:
        'Prospects arrive at the first call already understanding scope ranges, ROI assumptions, and how Hope Theory Labs structures milestone delivery.',
      points: [
        'Interactive tools pre-populate context straight into the contact brief',
        'Full Bangla and English parity serves both Dhaka founders and global teams',
        'Owned end-to-end as a living engineering benchmark',
      ],
      specLabel: 'Status',
      specValue: 'Live production platform',
    },
  },
};

const WORK_LENS_BN: Record<string, Record<WorkLensId, WorkLensContent>> = {
  shonchoy: {
    client: {
      headline: 'ঢাকার দোকানের কাউন্টারের বাস্তবতার জন্য তৈরি',
      summary:
        'দোকানদাররা যেকোনো ফোন বা ট্যাবলেট থেকে বাংলায় দ্রুত ক্যাশ সেল, আংশিক বাকি এবং স্টক আপডেট রেকর্ড করতে পারেন।',
      points: [
        'এক ট্যাপেই রসিদ, স্টক সমন্বয় এবং কাস্টমারের বাকি হিসাব একসাথে আপডেট হয়',
        'প্রশিক্ষণ ছাড়াই ব্যবহারযোগ্য সহজ বাংলা ইন্টারফেস',
        'দিনশেষের ক্যাশ হিসাব সরাসরি বাংলাদেশ সময় (Asia/Dhaka) অনুযায়ী মেলে',
      ],
      specLabel: 'মূল ইন্টারফেস',
      specValue: 'বাংলা POS ও বাকি খাতা',
    },
    architecture: {
      headline: 'অ্যাটমিক স্টক-লেজার রাইট ও বাংলাদেশ সময়ভিত্তিক ডে-এন্ড ক্লোজ',
      summary:
        'প্রতিটি বিক্রয় একটি অবিচ্ছিন্ন ট্রানজ্যাকশনে সম্পন্ন হয়, ফলে স্টক সংখ্যা এবং বাকি খাতার হিসাব কখনো অমিল হয় না।',
      points: [
        'রসিদ তৈরি, স্টক কমানো ও বাকি আপডেট—সব এক অ্যাটমিক ধাপে',
        'Asia/Dhaka টাইমজোন লক করা দৈনিক ক্লোজ রোলওভার',
        'মিড-রেঞ্জ অ্যান্ড্রয়েড ডিভাইসেও দ্রুত চলার মতো হালকা ওয়েব ক্লায়েন্ট',
      ],
      specLabel: 'সিস্টেম প্যাটার্ন',
      specValue: 'ট্রানজ্যাকশনাল POS + লেজার',
    },
    impact: {
      headline: 'খাতা-কলমের অনুমান বাদ দিয়ে নির্ভুল দৈনিক হিসাব',
      summary:
        'স্বাধীন খুচরা ব্যবসায়ীদের রাতের হিসাব মেলানোর ঝামেলা কমায় এবং অলিখিত বাকির ক্ষতি বন্ধ করে।',
      points: [
        'স্টক খাতা ও বাকি খাতায় আলাদা করে লেখার প্রয়োজন দূর করে',
        'ক্যাশ ড্রয়ার বনাম বকেয়া পাওনার তাৎক্ষণিক চিত্র দেয়',
        'এই পেজেই সরাসরি লাইভ ইন্টারঅ্যাক্টিভ ডেমো পরীক্ষা করা যায়',
      ],
      specLabel: 'অবস্থা',
      specValue: 'ইন-হাউস প্রোডাক্ট · লাইভ ডেমো',
    },
  },
  'rollers-republic': {
    client: {
      headline: 'লগইন ছাড়াই মোবাইল ক্যাটালগ থেকে সরাসরি WhatsApp অর্ডার',
      summary:
        'ক্রেতারা মোবাইলে পণ্য বেছে কোনো অ্যাকাউন্ট ছাড়াই ক্যাশ অন ডেলিভারি অর্ডার সরাসরি WhatsApp-এ নিশ্চিত করতে পারেন।',
      points: [
        'পাসওয়ার্ড বা জটিল চেকআউট ধাপ না থাকায় ড্রপ-অফ কমে',
        'প্রতিটি ট্যাপে পণ্যের পরিমাণ সাজানো WhatsApp বার্তায় যুক্ত হয়',
        'স্টোর টিম রাইডার ডিসপ্যাচের জন্য পরিষ্কার অর্ডার তথ্য পায়',
      ],
      specLabel: 'ক্রয় প্রক্রিয়া',
      specValue: 'মোবাইল ক্যাটালগ → WhatsApp COD',
    },
    architecture: {
      headline: 'স্ট্যাটিক-ফাস্ট ক্যাটালগ ও নির্ভুল ক্লায়েন্ট-সাইড অর্ডার এনকোডার',
      summary:
        'হালকা ব্রাউজার কার্ট স্টেট ও দ্রুত লোডিংয়ের মাধ্যমে ৪জি মোবাইলেও মুহূর্তেই যাচাইকৃত WhatsApp অর্ডার লিংক তৈরি করে।',
      points: [
        'মোবাইল নেটওয়ার্কের জন্য অপ্টিমাইজ করা হালকা স্টোরফ্রন্ট',
        'কার্ট আইটেম ও ডেলিভারি নির্দেশনা স্বয়ংক্রিয়ভাবে ফরম্যাট হয়',
        'মাসিক প্ল্যাটফর্ম ফি ছাড়াই সম্পূর্ণ ক্লায়েন্ট মালিকানাধীন ডোমেইন',
      ],
      specLabel: 'সিস্টেম প্যাটার্ন',
      specValue: 'মোবাইল SPA + WhatsApp লিংক',
    },
    impact: {
      headline: 'ইনবক্সের এলোমেলো মেসেজকে সাজানো অর্ডারে রূপান্তর করে',
      summary:
        'ক্যাশ অন ডেলিভারি ক্রেতাদের অভ্যাসের সাথে মানানসই পরিষ্কার অর্ডার ফ্লো তৈরি করে।',
      points: [
        'WhatsApp থ্রেডে ম্যানুয়াল অর্ডার টাইপিং ভুল কমায়',
        'সাধারণ অ্যান্ড্রয়েড ফোনেও দ্রুত কাজ করে',
        'আমাদের ফিক্সড-প্রাইস টাকা ওয়েবসাইট প্যাকেজের বাস্তব ভিত্তি',
      ],
      specLabel: 'অবস্থা',
      specValue: 'লাইভ ক্লায়েন্ট স্টোরফ্রন্ট',
    },
  },
  emberfall: {
    client: {
      headline: 'অ্যাপ স্টোর ছাড়াই ব্রাউজারে তাৎক্ষণিক ৬০fps আর্কেড গেম',
      summary:
        'লিংক খুললেই ডেস্কটপ বা মোবাইলে সরাসরি খেলা শুরু করা যায়—প্রথম লোডের পর অফলাইনেও কাজ করে।',
      points: [
        'টাচ ও কিবোর্ড—উভয় কন্ট্রোলেই সাবলীল অভিজ্ঞতা',
        'অতিরিক্ত অডিও ফাইল ডাউনলোড ছাড়াই সিন্থেসাইজড সাউন্ড',
        'হোম স্ক্রিনে ইনস্টলযোগ্য প্রোগ্রেসিভ ওয়েব অ্যাপ (PWA)',
      ],
      specLabel: 'অভিজ্ঞতা',
      specValue: '৬০fps ব্রাউজার ও অফলাইন PWA',
    },
    architecture: {
      headline: 'ফিক্সড-টাইমস্টেপ Canvas ইঞ্জিন ও Web Audio সিন্থেসিস',
      summary:
        'ভারী গেম ফ্রেমওয়ার্ক ছাড়াই নির্ভুল ফ্রেম বাজেট, কলিশন ম্যাথ ও অফলাইন ক্যাশিংয়ের প্রমাণ।',
      points: [
        'ফিক্সড-টাইমস্টেপ লুপে সব ডিভাইসে সমান ফিজিক্স গতি বজায় থাকে',
        'Web Audio অসিলেটর দিয়ে শূন্য অ্যাসেট সাইজে সাউন্ড তৈরি হয়',
        'Service Worker ক্যাশে অফলাইন রিপ্লে নিশ্চিত করে',
      ],
      specLabel: 'সিস্টেম প্যাটার্ন',
      specValue: 'HTML5 Canvas + Web Audio + SW',
    },
    impact: {
      headline: 'র-লেভেল ফ্রন্ট-এন্ড পারফরম্যান্স ও সিস্টেম শৃঙ্খলার প্রমাণ',
      summary:
        'একই ফ্রেম-বাজেট শৃঙ্খলা আমরা ডেটা-সমৃদ্ধ বিজনেস ড্যাশবোর্ড ও ইন্টারঅ্যাক্টিভ অ্যাপে প্রয়োগ করি।',
      points: [
        'ডেস্কটপ ও মোবাইল ব্রাউজারে স্থিতিশীল ৬০fps পারফরম্যান্স',
        'ক্ষুদ্র বান্ডেল সাইজ ও তাৎক্ষণিক লোডিং',
        'আজই সরাসরি ব্রাউজারে খেলা যায়',
      ],
      specLabel: 'অবস্থা',
      specValue: 'লাইভ স্টুডিও বিল্ড',
    },
  },
  'hope-theory-labs-site': {
    client: {
      headline: 'দাবির বদলে সরাসরি প্রমাণ দেখানোর স্টুডিও প্ল্যাটফর্ম',
      summary:
        'ইংরেজি ও বাংলা দ্বিভাষিক উপস্থাপনা, লাইভ ROI ক্যালকুলেটর, ওয়ার্কফ্লো স্যান্ডবক্স এবং স্বচ্ছ কেস স্টাডির সমন্বয়।',
      points: [
        'প্রতিটি সক্ষমতার সাথে বাস্তব ইন্টারঅ্যাক্টিভ ডেমো বা স্পষ্ট সীমারেখা',
        'হিন্দ শিলিগুড়ি ফন্টসহ পরিচ্ছন্ন বাংলা ও ইংরেজি অভিজ্ঞতা',
        'সরাসরি WhatsApp ও প্রজেক্ট ব্রিফ ইনটেক ফ্লো',
      ],
      specLabel: 'প্ল্যাটফর্ম ভূমিকা',
      specValue: 'দ্বিভাষিক স্টুডিও প্ল্যাটফর্ম',
    },
    architecture: {
      headline: 'প্রোগ্রেসিভ Three.js WebGL + React SPA + Express API ও Firestore',
      summary:
        'জিপিইউ-সচেতন Three.js ব্যাকগ্রাউন্ডের পাশাপাশি স্ট্যাটিক ফলব্যাক, লেজি-লোডেড রুট এবং সুরক্ষিত Firestore ডেটা লেয়ার।',
      points: [
        'রুট-ভিত্তিক কোড স্প্লিটিং মোবাইল নেটওয়ার্কে দ্রুত লোড নিশ্চিত করে',
        'রিডিউসড-মোশন ও নো-WebGL ফলব্যাক মূল শেলেই যুক্ত',
        'প্রতিটি বিল্ডে ডিজাইন টোকেন, SEO রুট ও সিকিউরিটি রুল যাচাই হয়',
      ],
      specLabel: 'সিস্টেম প্যাটার্ন',
      specValue: 'React + Vite + Three.js + Express',
    },
    impact: {
      headline: 'ভিজিটরদের আগ্রহকে তথ্যসমৃদ্ধ প্রজেক্ট ব্রিফে রূপান্তর করে',
      summary:
        'প্রথম কলের আগেই ক্লায়েন্টরা স্কোপ, বাজেট ধারণা ও মাইলস্টোন প্রক্রিয়া সম্পর্কে পরিষ্কার ধারণা পান।',
      points: [
        'ইন্টারঅ্যাক্টিভ টুলগুলো থেকে সরাসরি ব্রিফ ফর্মে কনটেক্সট যুক্ত হয়',
        'ঢাকা ও আন্তর্জাতিক—উভয় ধরনের টিমের জন্য সমান উপযোগী',
        'আমাদের নিজস্ব ইঞ্জিনিয়ারিং মানদণ্ডের লাইভ উদাহরণ',
      ],
      specLabel: 'অবস্থা',
      specValue: 'লাইভ প্রোডাকশন প্ল্যাটফর্ম',
    },
  },
};

export function getWorkLensContent(
  slug: string,
  lens: WorkLensId,
  lang: Lang,
): WorkLensContent {
  const table = lang === 'bn' ? WORK_LENS_BN : WORK_LENS_EN;
  const project = table[slug] ?? table['shonchoy'];
  return project[lens] ?? project.client;
}

export function stepDeckSlide(current: number, delta: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  const safeTotal = Math.floor(total);
  const safeCurrent = Number.isFinite(current) ? Math.floor(current) : 0;
  const safeDelta = Number.isFinite(delta) ? Math.floor(delta) : 0;
  return (((safeCurrent + safeDelta) % safeTotal) + safeTotal) % safeTotal;
}

export function formatSlideCounter(index: number, total: number): string {
  const safeTotal = Math.max(1, Math.floor(total));
  const clamped = Math.min(Math.max(0, Math.floor(index)), safeTotal - 1) + 1;
  return `${String(clamped).padStart(2, '0')} / ${String(safeTotal).padStart(2, '0')}`;
}
