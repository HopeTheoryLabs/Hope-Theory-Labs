import { en } from '../content/en';
import { bn } from '../content/bn';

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
    timeline: 'Scoped per workflow',
    deliverable: 'Workflow map, working prototype on live tools & production handoff',
    proofLabel: 'Embedded with operators',
  },
  'custom-software': {
    timeline: 'Milestone-based',
    deliverable: 'Typed web/mobile product, authenticated APIs & client-owned repository',
    proofLabel: 'Repository handover plan',
  },
  'ai-integration': {
    timeline: 'Scoped after discovery',
    deliverable: 'Source-grounded AI pipeline with human approval gates & evals',
    proofLabel: 'Human-in-the-loop controls',
  },
  'enterprise-systems-data': {
    timeline: 'Phased rollout',
    deliverable: 'Idempotent CRM/ERP connectors, unified schema & operational dashboard',
    proofLabel: 'Integration planning',
  },
  'ai-audit': {
    timeline: 'Standalone discovery',
    deliverable: 'Workflow friction map, data readiness check & ranked build roadmap',
    proofLabel: 'Clear go / no-go clarity',
  },
  'managed-engineering': {
    timeline: 'Monthly · Written support scope',
    deliverable: 'Production monitoring, bug triage & steady scoped feature iterations',
    proofLabel: 'Agreed support hours',
  },
};

const CAPABILITY_META_BN: Record<string, CapabilityProofMeta> = {
  'forward-deployed-engineering': {
    timeline: 'ওয়ার্কফ্লো অনুযায়ী স্কোপ',
    deliverable: 'ওয়ার্কফ্লো ম্যাপ, লাইভ টুলে প্রোটোটাইপ ও প্রোডাকশন হ্যান্ডঅফ',
    proofLabel: 'অপারেশন টিমের সাথে সরাসরি কাজ',
  },
  'custom-software': {
    timeline: 'মাইলস্টোন ভিত্তিক',
    deliverable: 'ওয়েব/মোবাইল অ্যাপ, সুরক্ষিত API ও সম্পূর্ণ ক্লায়েন্ট মালিকানাধীন কোড',
    proofLabel: 'কোড হস্তান্তরের পরিকল্পনা',
  },
  'ai-integration': {
    timeline: 'ডিসকভারির পর স্কোপ',
    deliverable: 'নিজস্ব ডেটাভিত্তিক AI পাইপলাইন, হিউম্যান অ্যাপ্রুভাল ও ইভ্যালুয়েশন',
    proofLabel: 'হিউম্যান-ইন-দ্য-লুপ নিয়ন্ত্রণ',
  },
  'enterprise-systems-data': {
    timeline: 'ধাপে ধাপে রোলআউট',
    deliverable: 'CRM/ERP কানেক্টর, ইউনিফায়েড ডেটা মডেল ও অপারেশনাল ড্যাশবোর্ড',
    proofLabel: 'পুরনো সিস্টেম না বদলেই সংযোগ',
  },
  'ai-audit': {
    timeline: 'স্বতন্ত্র ডিসকভারি',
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
      { id: 'client', label: 'ব্যবহার' },
      { id: 'architecture', label: 'আর্কিটেকচার' },
      { id: 'impact', label: 'যাচাই' },
    ];
  }
  return [
    { id: 'client', label: 'Use case' },
    { id: 'architecture', label: 'Architecture' },
    { id: 'impact', label: 'Review' },
  ];
}

// Keep examples and labels tied to the same reviewed copy as the detail page.
export function getWorkLensContent(slug: string, lens: WorkLensId, lang: Lang): WorkLensContent {
  const local = lang === 'bn';
  const cases = (local ? bn : en).work.cases;
  const project = cases.find(item => item.slug === slug) ?? cases[0];
  const views = {
    client: [local ? 'কাজের ধরন' : 'The task', project.problem],
    architecture: [local ? 'কীভাবে কাজ করে' : 'How it works', project.summary],
    impact: [local ? 'কী যাচাই করবেন' : 'What to check', project.demonstrates],
  };
  const [headline, summary] = views[lens];
  return {
    headline, summary, points: [...project.deliverables],
    specLabel: local ? 'অবস্থা' : 'Status', specValue: project.tag,
  };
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
