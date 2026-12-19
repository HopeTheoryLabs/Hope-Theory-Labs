import test from 'node:test';
import assert from 'node:assert/strict';
import { buildProposalDossier } from './proposalBrief';
import {
  buildLeadReplyLink,
  buildProjectBriefFromDossier,
  clampEstimatedBdt,
  filterDashboardLeads,
  filterProjectBriefs,
  getBriefStatusMeta,
  validateProjectBriefDraft,
  type StoredProjectBrief,
} from './studioDashboard';

test('validateProjectBriefDraft enforces firestore.rules bounds and bilingual errors', () => {
  const bad = validateProjectBriefDraft(
    {
      businessName: 'A',
      contactChannel: '123',
      tier: 'Pro',
      serviceCategory: 'AI Integration',
      requirements: 'short',
      estimatedBdt: -50,
      status: 'submitted',
    },
    'bn',
  );
  assert.equal(bad.valid, false);
  assert.match(bad.errors.businessName ?? '', /[\u0980-\u09FF]/);
  assert.match(bad.errors.contactChannel ?? '', /[\u0980-\u09FF]/);
  assert.match(bad.errors.requirements ?? '', /[\u0980-\u09FF]/);
  assert.equal(bad.sanitized.estimatedBdt, 0);

  const ok = validateProjectBriefDraft({
    businessName: 'Apex Knitwear Dhaka',
    contactChannel: '+8801711000000',
    tier: 'Enterprise',
    serviceCategory: 'AI Integration',
    requirements: 'Automate Bangla and English PO parsing into Google Sheets and ERP.',
    estimatedBdt: 9_500_000,
    status: 'submitted',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized.estimatedBdt, 5_000_000);
  assert.equal(clampEstimatedBdt(Number.NaN), 0);
});

test('buildProjectBriefFromDossier converts ExecutiveProposalDossier into a valid Firestore ProjectBrief payload', () => {
  const dossier = buildProposalDossier({
    lang: 'en',
    currency: 'BDT',
    preparedFor: 'Meghna Logistics',
    generatedAt: new Date('2026-12-19T12:00:00.000Z'),
    roi: {
      presetLabel: 'Distribution & Logistics',
      teamSize: 25,
      annualHoursSaved: 3600,
      annualSavingsBdt: 3200000,
      workflows: [
        {
          label: 'Challan & Invoice Parsing',
          annualHoursSaved: 2000,
          annualSavingsBdt: 1800000,
          sharePercent: 56,
        },
      ],
    },
    scope: {
      trackLabel: 'AI Pilot & Integration',
      totalWeeks: 6,
      minBdt: 220000,
      maxBdt: 340000,
      modules: ['Gemini AI Workflow', 'ERP Webhook'],
    },
  });

  const draft = buildProjectBriefFromDossier(dossier, 'ops@meghna.bd');
  const check = validateProjectBriefDraft(draft);
  assert.equal(check.valid, true);
  assert.equal(draft.businessName, 'Meghna Logistics');
  assert.equal(draft.tier, 'Enterprise');
  assert.equal(draft.serviceCategory, 'AI Integration');
  assert.equal(draft.estimatedBdt, 280000);
  assert.ok(draft.requirements.includes(dossier.referenceId));
});

test('filterDashboardLeads, filterProjectBriefs, reply links, and status metadata work accurately', () => {
  const leads = [
    {
      id: 'l1',
      name: 'Nadia Rahman',
      contact: 'nadia@acme.bd',
      need: 'Need AI document workflow for ERP',
      packageName: 'AI Pilot',
      lang: 'en' as const,
      createdAt: '2026-12-19T10:00:00Z',
    },
    {
      id: 'l2',
      name: 'Karim Uddin',
      contact: '01718463471',
      need: 'কাউন্টার ওয়েবসাইট প্যাকেজ',
      lang: 'bn' as const,
      createdAt: '2026-12-19T11:00:00Z',
    },
  ];

  assert.equal(filterDashboardLeads(leads, 'erp', 'all').length, 1);
  assert.equal(filterDashboardLeads(leads, '', 'bn').length, 1);

  const emailReply = buildLeadReplyLink('nadia@acme.bd');
  assert.equal(emailReply?.kind, 'email');
  assert.ok(emailReply?.href.startsWith('mailto:nadia@acme.bd'));

  const waReply = buildLeadReplyLink('01718463471');
  assert.equal(waReply?.kind, 'whatsapp');
  assert.equal(waReply?.href, 'https://wa.me/8801718463471');

  const briefs: StoredProjectBrief[] = [
    {
      id: 'b1',
      ownerId: 'u1',
      businessName: 'Dhaka Retail Co',
      contactChannel: 'ceo@retail.bd',
      tier: 'Pro',
      serviceCategory: 'Custom Development',
      requirements: 'Inventory and baki ledger sync across 4 branches.',
      estimatedBdt: 180000,
      status: 'reviewing',
      createdAt: '2026-12-19T08:00:00Z',
      updatedAt: '2026-12-19T09:00:00Z',
    },
  ];

  assert.equal(filterProjectBriefs(briefs, 'baki', 'reviewing').length, 1);
  assert.equal(filterProjectBriefs(briefs, 'baki', 'approved').length, 0);
  assert.equal(getBriefStatusMeta('approved', 'en').tone, 'green');
  assert.match(getBriefStatusMeta('reviewing', 'bn').label, /[\u0980-\u09FF]/);
});
