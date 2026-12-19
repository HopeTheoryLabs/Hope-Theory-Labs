import type { ExecutiveProposalDossier } from './proposalBrief';

export type ProjectBriefTier = 'Starter' | 'Pro' | 'Enterprise';
export type ProjectBriefCategory =
  | 'WhatsApp Order'
  | 'Custom Development'
  | 'AI Integration'
  | 'Maintenance';
export type ProjectBriefStatus = 'draft' | 'submitted' | 'reviewing' | 'approved';

export const PROJECT_BRIEF_TIERS: readonly ProjectBriefTier[] = ['Starter', 'Pro', 'Enterprise'];
export const PROJECT_BRIEF_CATEGORIES: readonly ProjectBriefCategory[] = [
  'AI Integration',
  'Custom Development',
  'WhatsApp Order',
  'Maintenance',
];
export const ADMIN_REVIEW_STATUSES: readonly Exclude<ProjectBriefStatus, 'draft'>[] = [
  'submitted',
  'reviewing',
  'approved',
];

export interface StoredProjectBrief {
  id: string;
  ownerId: string;
  businessName: string;
  contactChannel: string;
  tier: ProjectBriefTier;
  serviceCategory: ProjectBriefCategory;
  requirements: string;
  estimatedBdt: number;
  status: ProjectBriefStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectBriefDraftInput {
  businessName: string;
  contactChannel: string;
  tier: ProjectBriefTier;
  serviceCategory: ProjectBriefCategory;
  requirements: string;
  estimatedBdt: number;
  status: 'draft' | 'submitted';
}

export interface ProjectBriefValidation {
  valid: boolean;
  errors: Partial<Record<keyof ProjectBriefDraftInput, string>>;
  sanitized: ProjectBriefDraftInput;
}

export function normalizeBriefTier(raw: string): ProjectBriefTier {
  if (raw === 'Starter' || raw === 'Pro' || raw === 'Enterprise') return raw;
  return 'Pro';
}

export function normalizeBriefCategory(raw: string): ProjectBriefCategory {
  if (
    raw === 'WhatsApp Order' ||
    raw === 'Custom Development' ||
    raw === 'AI Integration' ||
    raw === 'Maintenance'
  ) {
    return raw;
  }
  return 'AI Integration';
}

export function normalizeBriefStatus(raw: string): ProjectBriefStatus {
  if (raw === 'draft' || raw === 'submitted' || raw === 'reviewing' || raw === 'approved') {
    return raw;
  }
  return 'submitted';
}

export function clampEstimatedBdt(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(5_000_000, Math.round(raw)));
}

export function validateProjectBriefDraft(
  input: ProjectBriefDraftInput,
  lang: 'en' | 'bn' = 'en',
): ProjectBriefValidation {
  const isBn = lang === 'bn';
  const businessName = input.businessName.trim().slice(0, 100);
  const contactChannel = input.contactChannel.trim().slice(0, 120);
  const requirements = input.requirements.trim().slice(0, 1000);
  const estimatedBdt = clampEstimatedBdt(Number(input.estimatedBdt));
  const tier = normalizeBriefTier(input.tier);
  const serviceCategory = normalizeBriefCategory(input.serviceCategory);
  const status: 'draft' | 'submitted' = input.status === 'draft' ? 'draft' : 'submitted';

  const errors: ProjectBriefValidation['errors'] = {};
  if (businessName.length < 2) {
    errors.businessName = isBn
      ? 'প্রতিষ্ঠান বা টিমের নাম কমপক্ষে ২ অক্ষরের হতে হবে।'
      : 'Business or team name must be at least 2 characters.';
  }
  if (contactChannel.length < 5) {
    errors.contactChannel = isBn
      ? 'সঠিক WhatsApp নম্বর বা ইমেইল দিন (কমপক্ষে ৫ অক্ষর)।'
      : 'Enter a WhatsApp number or email address (min 5 characters).';
  }
  if (requirements.length < 10) {
    errors.requirements = isBn
      ? 'প্রজেক্টের বিবরণ কমপক্ষে ১০ অক্ষরে লিখুন।'
      : 'Describe your scope or workflow goals (min 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      businessName,
      contactChannel,
      tier,
      serviceCategory,
      requirements,
      estimatedBdt,
      status,
    },
  };
}

export function buildProjectBriefFromDossier(
  dossier: ExecutiveProposalDossier,
  contactChannel: string,
): ProjectBriefDraftInput {
  const rawEstimate = dossier.scope
    ? Math.round((dossier.scope.minBdt + dossier.scope.maxBdt) / 2)
    : dossier.roi
      ? Math.round(Math.min(5_000_000, Math.max(45_000, dossier.roi.annualSavingsBdt * 0.15)))
      : 180_000;
  const estimatedBdt = clampEstimatedBdt(rawEstimate);

  let tier: ProjectBriefTier = 'Pro';
  if (estimatedBdt >= 250_000 || (dossier.roi?.teamSize ?? 0) >= 20) {
    tier = 'Enterprise';
  } else if (estimatedBdt <= 25_000) {
    tier = 'Starter';
  }

  let serviceCategory: ProjectBriefCategory = 'AI Integration';
  if (dossier.scope && !dossier.roi) {
    const label = dossier.scope.trackLabel.toLowerCase();
    if (label.includes('whatsapp') || label.includes('commerce') || label.includes('storefront')) {
      serviceCategory = 'WhatsApp Order';
    } else if (!label.includes('ai')) {
      serviceCategory = 'Custom Development';
    }
  }

  const reqParts: string[] = [`Ref ${dossier.referenceId}: ${dossier.executiveSummary}`];
  if (dossier.scope?.modules.length) {
    reqParts.push(`Modules: ${dossier.scope.modules.join(', ')}.`);
  }
  if (dossier.roi?.workflows?.length) {
    reqParts.push(
      `Workflows: ${dossier.roi.workflows
        .slice(0, 3)
        .map((w) => w.label)
        .join(', ')}.`,
    );
  }

  const cleanBusiness = dossier.preparedFor.trim().slice(0, 100);
  const businessName = cleanBusiness.length >= 2 ? cleanBusiness : 'Engineering & Operations Team';
  const cleanContact = contactChannel.trim().slice(0, 120);
  const safeContact = cleanContact.length >= 5 ? cleanContact : 'hopetheorylabs@gmail.com';
  const requirements = reqParts.join(' ').trim().slice(0, 1000);

  return {
    businessName,
    contactChannel: safeContact,
    tier,
    serviceCategory,
    requirements:
      requirements.length >= 10
        ? requirements
        : 'Executive proposal brief generated from Hope Theory Labs ROI and Scope tools.',
    estimatedBdt,
    status: 'submitted',
  };
}

export interface LeadFilterItem {
  id: string;
  name: string;
  contact: string;
  need: string;
  packageName?: string;
  lang: 'en' | 'bn';
  createdAt: string;
}

export function filterDashboardLeads<T extends LeadFilterItem>(
  leads: readonly T[],
  query: string,
  langFilter: 'all' | 'en' | 'bn' = 'all',
): T[] {
  const q = query.trim().toLowerCase();
  return leads.filter((lead) => {
    if (langFilter !== 'all' && lead.lang !== langFilter) return false;
    if (!q) return true;
    const hay = `${lead.name} ${lead.contact} ${lead.need} ${lead.packageName ?? ''}`.toLowerCase();
    return hay.includes(q);
  });
}

export function filterProjectBriefs(
  briefs: readonly StoredProjectBrief[],
  query: string,
  statusFilter: 'all' | ProjectBriefStatus = 'all',
): StoredProjectBrief[] {
  const q = query.trim().toLowerCase();
  return briefs.filter((brief) => {
    if (statusFilter !== 'all' && brief.status !== statusFilter) return false;
    if (!q) return true;
    const hay =
      `${brief.businessName} ${brief.contactChannel} ${brief.tier} ${brief.serviceCategory} ${brief.requirements}`.toLowerCase();
    return hay.includes(q);
  });
}

export function buildLeadReplyLink(
  contact: string,
): { kind: 'email' | 'whatsapp'; href: string } | null {
  const trimmed = contact.trim();
  if (!trimmed) return null;
  if (trimmed.includes('@')) {
    return {
      kind: 'email',
      href: `mailto:${trimmed}?subject=${encodeURIComponent('Hope Theory Labs — following up on your project brief')}`,
    };
  }
  const digits = trimmed.replace(/[^\d]/g, '');
  if (digits.length >= 7) {
    const normalized = digits.startsWith('0') ? `88${digits}` : digits;
    return {
      kind: 'whatsapp',
      href: `https://wa.me/${normalized}`,
    };
  }
  return null;
}

export function getBriefStatusMeta(
  status: ProjectBriefStatus,
  lang: 'en' | 'bn' = 'en',
): { label: string; tone: 'neutral' | 'brass' | 'amber' | 'green' } {
  const isBn = lang === 'bn';
  switch (status) {
    case 'draft':
      return { label: isBn ? 'খসড়া' : 'Draft', tone: 'neutral' };
    case 'submitted':
      return { label: isBn ? 'জমা দেওয়া হয়েছে' : 'Submitted', tone: 'brass' };
    case 'reviewing':
      return { label: isBn ? 'পর্যালোচনায়' : 'Reviewing', tone: 'amber' };
    case 'approved':
      return { label: isBn ? 'অনুমোদিত' : 'Approved', tone: 'green' };
  }
}
