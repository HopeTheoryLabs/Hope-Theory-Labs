import { formatMoney, formatMoneyRange, type DisplayCurrency } from './currency';

export type ScopeLang = 'en' | 'bn';

export type ScopeTrackId = 'ai-pilot' | 'web-app' | 'internal-ops' | 'fde-sprint';

export type ScopeModuleId =
  | 'bilingual-ui'
  | 'ai-hitl'
  | 'integrations'
  | 'rbac-admin'
  | 'offline-pwa'
  | 'qa-handover';

export type DeliveryPace = 'standard' | 'accelerated';

export interface ScopeTrackDef {
  id: ScopeTrackId;
  en: { label: string; summary: string };
  bn: { label: string; summary: string };
  baseWeeks: number;
  minBdt: number;
  maxBdt: number;
  defaultModules: ScopeModuleId[];
}

export interface ScopeModuleDef {
  id: ScopeModuleId;
  en: { label: string; detail: string };
  bn: { label: string; detail: string };
  weeks: number;
  minBdt: number;
  maxBdt: number;
}

export interface SprintPhase {
  id: 'discover' | 'build' | 'integrate' | 'launch';
  startWeek: number;
  endWeek: number;
  durationWeeks: number;
  widthPercent: number;
  en: { title: string; deliverable: string };
  bn: { title: string; deliverable: string };
}

export interface ScopeEstimateInput {
  trackId: ScopeTrackId;
  modules: readonly ScopeModuleId[];
  pace: DeliveryPace;
  currency: DisplayCurrency;
  lang: ScopeLang;
}

export interface ScopeEstimateResult {
  track: ScopeTrackDef;
  selectedModules: ScopeModuleDef[];
  pace: DeliveryPace;
  totalWeeks: number;
  minBdt: number;
  maxBdt: number;
  deposit50MinBdt: number;
  deposit50MaxBdt: number;
  approval25MinBdt: number;
  approval25MaxBdt: number;
  launch25MinBdt: number;
  launch25MaxBdt: number;
  phases: SprintPhase[];
  investmentLabel: string;
  summaryText: string;
  whatsappHref: string;
}

export const SCOPE_TRACKS: readonly ScopeTrackDef[] = [
  {
    id: 'ai-pilot',
    en: {
      label: 'AI Workflow Pilot',
      summary: 'Production AI extraction, classification, or Workspace automation with human approval gates.',
    },
    bn: {
      label: 'AI ওয়ার্কফ্লো পাইলট',
      summary: 'মানব অনুমোদন গেটসহ প্রোডাকশন AI ডেটা এক্সট্র্যাকশন বা Google Workspace অটোমেশন।',
    },
    baseWeeks: 3,
    minBdt: 120000,
    maxBdt: 180000,
    defaultModules: ['ai-hitl', 'integrations'],
  },
  {
    id: 'web-app',
    en: {
      label: 'Custom Web / Mobile Product',
      summary: 'Customer-facing portal, SaaS dashboard, or bilingual commerce platform built from clean architecture.',
    },
    bn: {
      label: 'কাস্টম ওয়েব / মোবাইল প্রোডাক্ট',
      summary: 'ক্লিন আর্কিটেকচারে তৈরি কাস্টমার পোর্টাল, SaaS ড্যাশবোর্ড বা দ্বিভাষিক কমার্স প্ল্যাটফর্ম।',
    },
    baseWeeks: 5,
    minBdt: 180000,
    maxBdt: 280000,
    defaultModules: ['bilingual-ui', 'rbac-admin'],
  },
  {
    id: 'internal-ops',
    en: {
      label: 'Internal Ops & Billing System',
      summary: 'Inventory, dues/baki ledgers, staff permissions, and automated reporting replacing spreadsheet friction.',
    },
    bn: {
      label: 'অপারেশনস ও বিলিং সিস্টেম',
      summary: 'স্প্রেডশিটের বদলে ইনভেন্টরি, বাকি খাতা, স্টাফ পারমিশন এবং স্বয়ংক্রিয় রিপোর্টিং সিস্টেম।',
    },
    baseWeeks: 6,
    minBdt: 220000,
    maxBdt: 340000,
    defaultModules: ['bilingual-ui', 'rbac-admin', 'offline-pwa'],
  },
  {
    id: 'fde-sprint',
    en: {
      label: 'Forward-Deployed Sprint',
      summary: 'Senior engineers embedded directly with your Dhaka or remote team to unblock critical roadmap milestones.',
    },
    bn: {
      label: 'ফরওয়ার্ড-ডিপ্লয়েড স্প্রিন্ট',
      summary: 'আপনার টিমের সাথে সরাসরি যুক্ত হয়ে গুরুত্বপূর্ণ রোডম্যাপ মাইলস্টোন দ্রুত সম্পন্ন করা।',
    },
    baseWeeks: 4,
    minBdt: 160000,
    maxBdt: 240000,
    defaultModules: ['ai-hitl', 'qa-handover'],
  },
];

export const SCOPE_MODULES: readonly ScopeModuleDef[] = [
  {
    id: 'bilingual-ui',
    en: {
      label: 'Bilingual Bangla & English UX',
      detail: 'Native Hind Siliguri typography, clean copy parity, and instant language switching.',
    },
    bn: {
      label: 'দ্বিভাষিক বাংলা ও ইংরেজি UX',
      detail: 'স্বাভাবিক বাংলা টাইপোগ্রাফি, পূর্ণ অনুবাদ সমতা এবং তাৎক্ষণিক ভাষা পরিবর্তন।',
    },
    weeks: 1,
    minBdt: 25000,
    maxBdt: 40000,
  },
  {
    id: 'ai-hitl',
    en: {
      label: 'Human-in-the-Loop AI Pipeline',
      detail: 'Structured Gemini extraction with confidence thresholds, approval queue, and audit trail.',
    },
    bn: {
      label: 'মানব-অনুমোদিত AI পাইপলাইন',
      detail: 'নির্ভুলতা যাচাই, অনুমোদন কিউ এবং অডিট লগসহ Gemini স্ট্রাকচার্ড এক্সট্র্যাকশন।',
    },
    weeks: 1,
    minBdt: 45000,
    maxBdt: 75000,
  },
  {
    id: 'integrations',
    en: {
      label: 'WhatsApp, Workspace & ERP Sync',
      detail: 'Webhooks and API connectors for Sheets, Drive, WhatsApp handoff, or existing accounting.',
    },
    bn: {
      label: 'WhatsApp, Workspace ও ERP সিঙ্ক',
      detail: 'Sheets, Drive, WhatsApp হ্যান্ডঅফ বা বিদ্যমান অ্যাকাউন্টিংয়ের সাথে নিরাপদ API সংযোগ।',
    },
    weeks: 1,
    minBdt: 35000,
    maxBdt: 60000,
  },
  {
    id: 'rbac-admin',
    en: {
      label: 'Role-Based Admin & Audit Console',
      detail: 'Scoped owner/staff permissions, Firestore security rules, and searchable activity logs.',
    },
    bn: {
      label: 'রোল-ভিত্তিক অ্যাডমিন ও অডিট কনসোল',
      detail: 'মালিক ও স্টাফ পারমিশন, নিরাপদ ডেটাবেস রুল এবং সার্চযোগ্য অ্যাক্টিভিটি লগ।',
    },
    weeks: 1,
    minBdt: 30000,
    maxBdt: 50000,
  },
  {
    id: 'offline-pwa',
    en: {
      label: 'Mobile-First PWA & Offline Queue',
      detail: 'Installable low-bandwidth web app that continues operating reliably on flaky connections.',
    },
    bn: {
      label: 'মোবাইল PWA ও অফলাইন কিউ',
      detail: 'দুর্বল নেটওয়ার্কেও নিরবচ্ছিন্নভাবে কাজ করার জন্য ইনস্টলযোগ্য লো-ব্যান্ডউইথ অ্যাপ।',
    },
    weeks: 1,
    minBdt: 25000,
    maxBdt: 45000,
  },
  {
    id: 'qa-handover',
    en: {
      label: 'Automated Tests & Handover Runbooks',
      detail: 'Playwright + accessibility CI checks, deployment scripts, and recorded team walkthroughs.',
    },
    bn: {
      label: 'স্বয়ংক্রিয় টেস্ট ও হ্যান্ডওভার ডকুমেন্টেশন',
      detail: 'Playwright ও অ্যাক্সেসিবিলিটি টেস্ট, ডিপ্লয়মেন্ট স্ক্রিপ্ট এবং টিম ট্রেনিং।',
    },
    weeks: 0.5,
    minBdt: 20000,
    maxBdt: 35000,
  },
];

export function getScopeTrack(trackId: ScopeTrackId): ScopeTrackDef {
  return SCOPE_TRACKS.find((t) => t.id === trackId) ?? SCOPE_TRACKS[0];
}

function buildSprintPhases(totalWeeks: number): SprintPhase[] {
  const safeTotal = Math.max(2, Math.round(totalWeeks));
  const discover = 1;
  const launch = 1;
  const middle = Math.max(0, safeTotal - discover - launch);

  if (middle === 0) {
    // 2-week ultra-compact sprint collapses build + integrate into week 1 & launch into week 2
    return [
      {
        id: 'discover',
        startWeek: 1,
        endWeek: 1,
        durationWeeks: 1,
        widthPercent: 50,
        en: {
          title: 'Architecture & Core Build',
          deliverable: 'Schema, workflows, and primary UI shipped to staging.',
        },
        bn: {
          title: 'আর্কিটেকচার ও মূল ডেভেলপমেন্ট',
          deliverable: 'ডেটা স্কিমা, ওয়ার্কফ্লো এবং মূল UI স্টেজিংয়ে ডিপ্লয়।',
        },
      },
      {
        id: 'launch',
        startWeek: 2,
        endWeek: 2,
        durationWeeks: 1,
        widthPercent: 50,
        en: {
          title: 'QA, Handover & Launch',
          deliverable: 'Security checks, production deploy, and full source handover.',
        },
        bn: {
          title: 'QA, হ্যান্ডওভার ও লঞ্চ',
          deliverable: 'নিরাপত্তা যাচাই, প্রোডাকশন লঞ্চ এবং সম্পূর্ণ সোর্স কোড হস্তান্তর।',
        },
      },
    ];
  }

  const build = middle === 1 ? 1 : Math.ceil(middle * 0.6);
  const integrate = middle - build;

  const phases: SprintPhase[] = [];
  let cursor = 1;

  const pushPhase = (
    id: SprintPhase['id'],
    duration: number,
    en: SprintPhase['en'],
    bn: SprintPhase['bn'],
  ) => {
    if (duration <= 0) return;
    const startWeek = cursor;
    const endWeek = cursor + duration - 1;
    cursor = endWeek + 1;
    phases.push({
      id,
      startWeek,
      endWeek,
      durationWeeks: duration,
      widthPercent: Math.round((duration / safeTotal) * 100),
      en,
      bn,
    });
  };

  pushPhase(
    'discover',
    discover,
    {
      title: 'Discovery & Architecture',
      deliverable: 'Data contract, security rules, and clickable prototype sign-off.',
    },
    {
      title: 'ডিসকভারি ও আর্কিটেকচার',
      deliverable: 'ডেটা মডেল, নিরাপত্তা নিয়ম এবং প্রোটোটাইপ অনুমোদন।',
    },
  );

  pushPhase(
    'build',
    build,
    {
      title: 'Core Engineering Sprint',
      deliverable: 'Production UI, backend routes, and selected capability modules.',
    },
    {
      title: 'মূল ইঞ্জিনিয়ারিং স্প্রিন্ট',
      deliverable: 'প্রোডাকশন UI, ব্যাকএন্ড রাউট এবং নির্বাচিত মডিউল বাস্তবায়ন।',
    },
  );

  pushPhase(
    'integrate',
    integrate,
    {
      title: 'Integrations & QA',
      deliverable: 'External APIs, edge-case testing, and real-data pilot verification.',
    },
    {
      title: 'ইন্টিগ্রেশন ও QA যাচাই',
      deliverable: 'এপিআই সংযোগ, এজ-কেস টেস্টিং এবং বাস্তব ডেটায় পাইলট যাচাই।',
    },
  );

  pushPhase(
    'launch',
    launch,
    {
      title: 'Launch & Code Handover',
      deliverable: 'Production cutover, team walkthrough, and 100% repo ownership.',
    },
    {
      title: 'লঞ্চ ও কোড হ্যান্ডওভার',
      deliverable: 'প্রোডাকশন ডিপ্লয়, টিম ট্রেনিং এবং ১০০% কোড মালিকানা হস্তান্তর।',
    },
  );

  return phases;
}

export function calculateScopeEstimate(input: ScopeEstimateInput): ScopeEstimateResult {
  const track = getScopeTrack(input.trackId);
  const uniqueIds = Array.from(new Set(input.modules));
  const selectedModules = SCOPE_MODULES.filter((m) => uniqueIds.includes(m.id));

  const rawWeeks =
    track.baseWeeks + selectedModules.reduce((sum, mod) => sum + mod.weeks, 0);
  const rawMinBdt =
    track.minBdt + selectedModules.reduce((sum, mod) => sum + mod.minBdt, 0);
  const rawMaxBdt =
    track.maxBdt + selectedModules.reduce((sum, mod) => sum + mod.maxBdt, 0);

  const isAccelerated = input.pace === 'accelerated';
  const totalWeeks = Math.max(
    2,
    Math.min(16, Math.round(isAccelerated ? rawWeeks * 0.75 : rawWeeks)),
  );
  const priceMultiplier = isAccelerated ? 1.2 : 1;
  const minBdt = Math.round((rawMinBdt * priceMultiplier) / 5000) * 5000;
  const maxBdt = Math.round((rawMaxBdt * priceMultiplier) / 5000) * 5000;

  const deposit50MinBdt = Math.round(minBdt * 0.5);
  const deposit50MaxBdt = Math.round(maxBdt * 0.5);
  const approval25MinBdt = Math.round(minBdt * 0.25);
  const approval25MaxBdt = Math.round(maxBdt * 0.25);
  const launch25MinBdt = minBdt - deposit50MinBdt - approval25MinBdt;
  const launch25MaxBdt = maxBdt - deposit50MaxBdt - approval25MaxBdt;

  const phases = buildSprintPhases(totalWeeks);
  const investmentLabel = formatMoneyRange(minBdt, maxBdt, input.currency);
  const moduleNames = selectedModules.map((m) => m[input.lang].label);
  const paceLabel =
    input.lang === 'bn'
      ? isAccelerated
        ? 'দ্রুত স্প্রিন্ট'
        : 'স্ট্যান্ডার্ড গতি'
      : isAccelerated
        ? 'Accelerated sprint'
        : 'Standard pace';

  const summaryText =
    input.lang === 'bn'
      ? `স্কোপ: ${track.bn.label} (${totalWeeks} সপ্তাহ, ${paceLabel}, আনুমানিক ${investmentLabel})${moduleNames.length ? ` · মডিউল: ${moduleNames.join(', ')}` : ''}`
      : `Scope: ${track.en.label} (${totalWeeks} wks, ${paceLabel}, est. ${investmentLabel})${moduleNames.length ? ` · Modules: ${moduleNames.join(', ')}` : ''}`;

  const depositLabel = `${formatMoney(deposit50MinBdt, input.currency, { roundUsdTo: 50 })}–${formatMoney(deposit50MaxBdt, input.currency, { roundUsdTo: 50 })}`;
  const waText =
    input.lang === 'bn'
      ? `আসসালামু আলাইকুম Hope Theory Labs, আমি প্রজেক্ট স্কোপ বিল্ডারে একটি পরিকল্পনা তৈরি করেছি:\n• ট্র্যাক: ${track.bn.label}\n• সময়সীমা: ~${totalWeeks} সপ্তাহ (${paceLabel})\n• আনুমানিক বাজেট: ${investmentLabel} (৫০% অগ্রিম: ${depositLabel})\n${moduleNames.length ? `• মডিউল: ${moduleNames.join(', ')}\n` : ''}এটি নিয়ে কথা বলতে চাই।`
      : `Hi Hope Theory Labs, I put together an indicative scope on your timeline builder:\n• Track: ${track.en.label}\n• Timeline: ~${totalWeeks} weeks (${paceLabel})\n• Indicative range: ${investmentLabel} (50% deposit: ${depositLabel})\n${moduleNames.length ? `• Modules: ${moduleNames.join(', ')}\n` : ''}Let's discuss a scoped proposal.`;

  return {
    track,
    selectedModules,
    pace: input.pace,
    totalWeeks,
    minBdt,
    maxBdt,
    deposit50MinBdt,
    deposit50MaxBdt,
    approval25MinBdt,
    approval25MaxBdt,
    launch25MinBdt,
    launch25MaxBdt,
    phases,
    investmentLabel,
    summaryText,
    whatsappHref: `https://wa.me/8801718463471?text=${encodeURIComponent(waText)}`,
  };
}
