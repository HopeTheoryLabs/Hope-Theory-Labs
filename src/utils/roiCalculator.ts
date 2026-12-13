import { whatsappLink } from '../content/types';
import { formatBdt } from './siteLogic';

export type RoiWorkflowId =
  | 'gemini-code-qa'
  | 'sheets-drive-sync'
  | 'gmail-calendar-ops'
  | 'gemini-doc-triage'
  | 'support-triage';

export type RoiPresetId =
  | 'software-team'
  | 'buying-house'
  | 'retail-distribution'
  | 'b2b-agency';

export type AdoptionPace = 'conservative' | 'standard' | 'full';

export interface RoiWorkflowDefinition {
  id: RoiWorkflowId;
  category: 'engineering' | 'operations';
  stack: 'Gemini AI' | 'Google Workspace' | 'Gemini + Workspace';
  efficiencyRate: number;
  engineeringRatio: number;
  en: {
    label: string;
    detail: string;
  };
  bn: {
    label: string;
    detail: string;
  };
}

export interface RoiPresetDefinition {
  id: RoiPresetId;
  teamSize: number;
  weeklyManualHoursPerPerson: number;
  hourlyRateBdt: number;
  workflows: RoiWorkflowId[];
  en: {
    label: string;
    context: string;
  };
  bn: {
    label: string;
    context: string;
  };
}

export interface RoiInputs {
  teamSize: number;
  weeklyManualHoursPerPerson: number;
  hourlyRateBdt: number;
  selectedWorkflows: RoiWorkflowId[];
  adoptionPace: AdoptionPace;
}

export interface RoiWorkflowContribution {
  id: RoiWorkflowId;
  annualHoursSaved: number;
  annualSavingsBdt: number;
  sharePercent: number;
}

export interface RoiEstimate {
  annualManualHours: number;
  effectiveRecoveryRate: number;
  isCapped: boolean;
  annualHoursSaved: number;
  monthlyHoursSaved: number;
  annualEngineeringHoursSaved: number;
  annualOpsHoursSaved: number;
  engineeringSharePercent: number;
  opsSharePercent: number;
  annualSavingsBdt: number;
  monthlySavingsBdt: number;
  fteEquivalent: number;
  contributions: RoiWorkflowContribution[];
  whatsappHref: string;
}

export const WORKING_WEEKS_PER_YEAR = 50;
export const ANNUAL_FTE_HOURS = 2000;
export const MAX_RECOVERY_RATE = 0.65;

export const ADOPTION_MULTIPLIERS: Record<AdoptionPace, number> = {
  conservative: 0.7,
  standard: 0.85,
  full: 1.0,
};

export const ROI_BOUNDS = {
  teamSize: { min: 1, max: 120, step: 1 },
  weeklyManualHoursPerPerson: { min: 2, max: 30, step: 1 },
  hourlyRateBdt: { min: 300, max: 3500, step: 50 },
} as const;

export const ROI_WORKFLOWS: RoiWorkflowDefinition[] = [
  {
    id: 'gemini-code-qa',
    category: 'engineering',
    stack: 'Gemini AI',
    efficiencyRate: 0.24,
    engineeringRatio: 0.88,
    en: {
      label: 'Gemini Code Review, Docs & QA',
      detail: 'PR summaries, regression test scaffolding, log triage, and technical handoff docs.',
    },
    bn: {
      label: 'Gemini কোড রিভিউ, ডকুমেন্টেশন ও QA',
      detail: 'PR সারাংশ, টেস্ট স্ক্যাফোল্ডিং, এরর লগ বিশ্লেষণ ও টেকনিক্যাল হ্যান্ডঅফ ডক।',
    },
  },
  {
    id: 'sheets-drive-sync',
    category: 'operations',
    stack: 'Google Workspace',
    efficiencyRate: 0.22,
    engineeringRatio: 0.24,
    en: {
      label: 'Google Sheets & Drive Reconciliation',
      detail: 'Automated inventory, billing, and KPI sheet updates with structured Drive filing.',
    },
    bn: {
      label: 'Google Sheets ও Drive অটো-সিঙ্ক',
      detail: 'ইনভেন্টরি, বিলিং ও দৈনিক KPI শিট আপডেট এবং স্বয়ংক্রিয় Drive ফাইলিং।',
    },
  },
  {
    id: 'gemini-doc-triage',
    category: 'engineering',
    stack: 'Gemini + Workspace',
    efficiencyRate: 0.2,
    engineeringRatio: 0.42,
    en: {
      label: 'Gemini PO, Invoice & Bangla/EN Parsing',
      detail: 'Extract structured line items from supplier PDFs, challans, and emails into Sheets/ERP.',
    },
    bn: {
      label: 'Gemini চালান, PO ও বাংলা/ইংরেজি ডকুমেন্ট পার্সিং',
      detail: 'সাপ্লায়ার PDF, চালান ও ইমেইল থেকে ডেটা তুলে সরাসরি Sheets বা ERP-তে এন্ট্রি।',
    },
  },
  {
    id: 'gmail-calendar-ops',
    category: 'operations',
    stack: 'Google Workspace',
    efficiencyRate: 0.16,
    engineeringRatio: 0.15,
    en: {
      label: 'Gmail Triage & Calendar Workflows',
      detail: 'Auto-label client threads, draft status follow-ups, and convert meeting notes into tasks.',
    },
    bn: {
      label: 'Gmail ট্রায়াজ ও Calendar ওয়ার্কফ্লো',
      detail: 'ক্লায়েন্ট ইমেইল বাছাই, ফলো-আপ খসড়া ও মিটিং নোট থেকে স্বয়ংক্রিয় টাস্ক তৈরি।',
    },
  },
  {
    id: 'support-triage',
    category: 'operations',
    stack: 'Gemini + Workspace',
    efficiencyRate: 0.14,
    engineeringRatio: 0.2,
    en: {
      label: 'Bilingual Client & Internal Support Desk',
      detail: 'Grounded Bangla/English replies for repetitive order, policy, and SOP queries.',
    },
    bn: {
      label: 'দ্বিভাষিক ক্লায়েন্ট ও অভ্যন্তরীণ সাপোর্ট ডেস্ক',
      detail: 'অর্ডার, নীতিমালা ও SOP প্রশ্নের জন্য নির্ভরযোগ্য বাংলা ও ইংরেজি খসড়া উত্তর।',
    },
  },
];

export const ROI_PRESETS: RoiPresetDefinition[] = [
  {
    id: 'software-team',
    teamSize: 12,
    weeklyManualHoursPerPerson: 10,
    hourlyRateBdt: 1200,
    workflows: ['gemini-code-qa', 'sheets-drive-sync', 'gmail-calendar-ops'],
    en: {
      label: 'Dhaka Software Team',
      context: 'Product & engineering teams reducing QA, documentation, and sprint reporting overhead.',
    },
    bn: {
      label: 'ঢাকা সফটওয়্যার টিম',
      context: 'QA, ডকুমেন্টেশন ও স্প্রিন্ট রিপোর্টিংয়ের পুনরাবৃত্ত কাজ কমাতে চাওয়া প্রোডাক্ট টিম।',
    },
  },
  {
    id: 'buying-house',
    teamSize: 18,
    weeklyManualHoursPerPerson: 14,
    hourlyRateBdt: 750,
    workflows: ['gemini-doc-triage', 'sheets-drive-sync', 'gmail-calendar-ops'],
    en: {
      label: 'RMG & Buying House',
      context: 'Merchandising & operations teams handling buyer POs, TNA sheets, and daily email updates.',
    },
    bn: {
      label: 'গার্মেন্টস ও বায়িং হাউস',
      context: 'বায়ার PO, TNA শিট ও দৈনিক ইমেইল সমন্বয়ে ব্যস্ত মার্চেন্ডাইজিং ও অপারেশনস টিম।',
    },
  },
  {
    id: 'retail-distribution',
    teamSize: 10,
    weeklyManualHoursPerPerson: 12,
    hourlyRateBdt: 650,
    workflows: ['sheets-drive-sync', 'gemini-doc-triage', 'support-triage'],
    en: {
      label: 'Retail & Distribution',
      context: 'Multi-branch Dhaka shops reconciling stock sheets, supplier challans, and customer queries.',
    },
    bn: {
      label: 'রিটেইল ও ডিস্ট্রিবিউশন',
      context: 'একাধিক শাখার স্টক শিট, সাপ্লায়ার চালান ও ক্রেতার প্রশ্ন সামলানো ঢাকা ব্যবসা।',
    },
  },
  {
    id: 'b2b-agency',
    teamSize: 8,
    weeklyManualHoursPerPerson: 11,
    hourlyRateBdt: 950,
    workflows: ['gemini-doc-triage', 'gmail-calendar-ops', 'support-triage'],
    en: {
      label: 'Dhaka B2B Agency',
      context: 'Service teams automating client reporting, proposal prep, and Drive/Gmail handoffs.',
    },
    bn: {
      label: 'ঢাকা B2B এজেন্সি',
      context: 'ক্লায়েন্ট রিপোর্ট, প্রপোজাল প্রস্তুতি ও Gmail/Drive হ্যান্ডঅফ অটোমেট করতে চাওয়া টিম।',
    },
  },
];

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function getPresetById(id: RoiPresetId): RoiPresetDefinition {
  return ROI_PRESETS.find((preset) => preset.id === id) ?? ROI_PRESETS[0];
}

export function calculateRoiEstimate(inputs: RoiInputs, lang: 'en' | 'bn' = 'en'): RoiEstimate {
  const teamSize = Math.round(clamp(inputs.teamSize, ROI_BOUNDS.teamSize.min, ROI_BOUNDS.teamSize.max));
  const weeklyHours = Math.round(
    clamp(
      inputs.weeklyManualHoursPerPerson,
      ROI_BOUNDS.weeklyManualHoursPerPerson.min,
      ROI_BOUNDS.weeklyManualHoursPerPerson.max,
    ),
  );
  const hourlyRateBdt = Math.round(
    clamp(inputs.hourlyRateBdt, ROI_BOUNDS.hourlyRateBdt.min, ROI_BOUNDS.hourlyRateBdt.max),
  );

  const uniqueIds = new Set(inputs.selectedWorkflows);
  const activeWorkflows = ROI_WORKFLOWS.filter((wf) => uniqueIds.has(wf.id));
  const annualManualHours = teamSize * weeklyHours * WORKING_WEEKS_PER_YEAR;
  const adoptionMultiplier = ADOPTION_MULTIPLIERS[inputs.adoptionPace] ?? ADOPTION_MULTIPLIERS.standard;

  if (activeWorkflows.length === 0) {
    const emptyMsg =
      lang === 'bn'
        ? `হ্যালো Hope Theory Labs, আমাদের ${teamSize} জনের ঢাকা টিমের জন্য Gemini AI ও Google Workspace অটোমেশন স্কোপ নিয়ে কথা বলতে চাই।`
        : `Hi Hope Theory Labs, I'd like to discuss scoping Gemini AI and Google Workspace automation for our ${teamSize}-person team in Dhaka.`;

    return {
      annualManualHours,
      effectiveRecoveryRate: 0,
      isCapped: false,
      annualHoursSaved: 0,
      monthlyHoursSaved: 0,
      annualEngineeringHoursSaved: 0,
      annualOpsHoursSaved: 0,
      engineeringSharePercent: 0,
      opsSharePercent: 0,
      annualSavingsBdt: 0,
      monthlySavingsBdt: 0,
      fteEquivalent: 0,
      contributions: [],
      whatsappHref: `${whatsappLink}?text=${encodeURIComponent(emptyMsg)}`,
    };
  }

  const rawRateSum = activeWorkflows.reduce((sum, wf) => sum + wf.efficiencyRate, 0);
  const isCapped = rawRateSum > MAX_RECOVERY_RATE;
  const cappedBaseRate = Math.min(MAX_RECOVERY_RATE, rawRateSum);
  const effectiveRecoveryRate = cappedBaseRate * adoptionMultiplier;

  const annualHoursSaved = Math.round(annualManualHours * effectiveRecoveryRate);
  const monthlyHoursSaved = Math.round(annualHoursSaved / 12);

  const weightedEngRatio =
    activeWorkflows.reduce((sum, wf) => sum + wf.efficiencyRate * wf.engineeringRatio, 0) /
    rawRateSum;

  const annualEngineeringHoursSaved = Math.round(annualHoursSaved * weightedEngRatio);
  const annualOpsHoursSaved = Math.max(0, annualHoursSaved - annualEngineeringHoursSaved);
  const engineeringSharePercent =
    annualHoursSaved > 0 ? Math.round((annualEngineeringHoursSaved / annualHoursSaved) * 100) : 0;
  const opsSharePercent = annualHoursSaved > 0 ? 100 - engineeringSharePercent : 0;

  const annualSavingsBdt = annualHoursSaved * hourlyRateBdt;
  const monthlySavingsBdt = Math.round(annualSavingsBdt / 12);
  const fteEquivalent = Number((annualHoursSaved / ANNUAL_FTE_HOURS).toFixed(1));

  const contributions: RoiWorkflowContribution[] = activeWorkflows.map((wf) => {
    const proportion = wf.efficiencyRate / rawRateSum;
    const wfHours = Math.round(annualHoursSaved * proportion);
    return {
      id: wf.id,
      annualHoursSaved: wfHours,
      annualSavingsBdt: wfHours * hourlyRateBdt,
      sharePercent: Math.round(proportion * 100),
    };
  });

  const selectedNames = activeWorkflows.map((wf) => wf.en.label).join(', ');
  const summaryMessage = `Hi Hope Theory Labs, our Dhaka team (${teamSize} people, ${weeklyHours} manual hrs/wk/person at ${formatBdt(hourlyRateBdt)}/hr) modeled ~${annualHoursSaved.toLocaleString('en-US')} hrs/yr saved (${annualEngineeringHoursSaved.toLocaleString('en-US')} eng + ${annualOpsHoursSaved.toLocaleString('en-US')} ops, est. ${formatBdt(annualSavingsBdt)}/yr) with Gemini AI & Google Workspace: ${selectedNames}. Let's scope a pilot.`;

  return {
    annualManualHours,
    effectiveRecoveryRate,
    isCapped,
    annualHoursSaved,
    monthlyHoursSaved,
    annualEngineeringHoursSaved,
    annualOpsHoursSaved,
    engineeringSharePercent,
    opsSharePercent,
    annualSavingsBdt,
    monthlySavingsBdt,
    fteEquivalent,
    contributions,
    whatsappHref: `${whatsappLink}?text=${encodeURIComponent(summaryMessage)}`,
  };
}
