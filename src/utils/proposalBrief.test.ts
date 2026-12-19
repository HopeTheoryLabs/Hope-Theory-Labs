import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProposalDossier,
  buildProposalFilename,
  buildProposalHtmlDocument,
  buildProposalMarkdown,
  buildShareableBriefUrl,
  decodeShareableBriefParam,
  encodeShareableBriefParam,
} from './proposalBrief';

test('buildProposalDossier merges ROI and Scope inputs into a deterministic bilingual dossier', () => {
  const fixedDate = new Date('2026-12-19T12:00:00.000Z');
  const dossier = buildProposalDossier({
    lang: 'en',
    currency: 'BDT',
    preparedFor: 'Apex Knitwear Dhaka',
    generatedAt: fixedDate,
    roi: {
      presetLabel: 'RMG & Buying House',
      teamSize: 28,
      annualHoursSaved: 4200,
      fteEquivalent: 2.1,
      annualSavingsBdt: 3780000,
      workflows: [
        {
          label: 'Gemini PO, Invoice & Bangla/EN Parsing',
          annualHoursSaved: 2400,
          annualSavingsBdt: 2160000,
          sharePercent: 57,
        },
      ],
    },
    scope: {
      trackLabel: 'AI Pilot & Integration',
      totalWeeks: 6,
      minBdt: 180000,
      maxBdt: 310000,
      modules: ['Gemini AI Workflow', 'Google Workspace Sync'],
      phases: [
        { weekSpan: 'Wk 1', title: 'Discovery & Architecture', deliverable: 'Written blueprint' },
      ],
    },
  });

  assert.match(dossier.referenceId, /^HTL-20261219-\d{4}$/);
  assert.equal(dossier.preparedFor, 'Apex Knitwear Dhaka');
  assert.ok(dossier.kpis.length >= 4);
  assert.ok(dossier.whatsappHref.startsWith('https://wa.me/8801718463471?text='));
  assert.equal(
    buildProposalFilename(dossier, 'html'),
    `hope-theory-labs-brief-${dossier.referenceId.toLowerCase()}.html`,
  );
});

test('buildProposalMarkdown and buildProposalHtmlDocument format sections cleanly and escape HTML safely', () => {
  const dossier = buildProposalDossier({
    lang: 'bn',
    currency: 'USD',
    preparedFor: '<script>alert("xss")</script> Dhaka Ops',
    generatedAt: new Date('2026-12-19T12:00:00.000Z'),
    roi: {
      presetLabel: 'ঢাকা সফটওয়্যার টিম',
      teamSize: 12,
      annualHoursSaved: 3162,
      annualSavingsBdt: 3794400,
    },
  });

  const md = buildProposalMarkdown(dossier);
  assert.ok(md.includes(dossier.referenceId));
  assert.ok(md.includes('3,162'));

  const html = buildProposalHtmlDocument(dossier);
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
  assert.equal(html.includes('<script>alert'), false);
  assert.ok(html.includes('@media print'));
});

test('encodeShareableBriefParam & decodeShareableBriefParam round-trip bilingual ROI + Scope payloads safely', () => {
  const fixedDate = new Date('2026-12-19T12:00:00.000Z');
  const input = {
    lang: 'bn' as const,
    currency: 'USD' as const,
    preparedFor: 'ঢাকা লজিস্টিকস টিম',
    generatedAt: fixedDate,
    roi: {
      presetLabel: 'ঢাকা ইঞ্জিনিয়ারিং টিম',
      teamSize: 18,
      annualHoursSaved: 2880,
      fteEquivalent: 1.4,
      annualSavingsBdt: 2592000,
      workflows: [
        {
          label: 'Gemini ইনভয়েস ও চালান পার্সিং',
          annualHoursSaved: 1800,
          annualSavingsBdt: 1620000,
          sharePercent: 63,
        },
      ],
    },
    scope: {
      trackLabel: 'AI পাইলট ও অটোমেশন',
      totalWeeks: 5,
      minBdt: 180000,
      maxBdt: 290000,
      modules: ['Gemini AI Workflow', 'Workspace Sync'],
      phases: [
        { weekSpan: 'সপ্তাহ ১', title: 'ডিসকভারি', deliverable: 'আর্কিটেকচার ব্লুপ্রিন্ট' },
      ],
    },
  };

  const url = buildShareableBriefUrl(input, 'https://hopetheorylabs.vercel.app');
  assert.ok(url.startsWith('https://hopetheorylabs.vercel.app/?brief='));
  const param = new URL(url).searchParams.get('brief');
  assert.ok(param && param.length > 20);

  const decoded = decodeShareableBriefParam(param);
  assert.ok(decoded);
  assert.equal(decoded.lang, 'bn');
  assert.equal(decoded.currency, 'USD');
  assert.equal(decoded.preparedFor, 'ঢাকা লজিস্টিকস টিম');
  assert.equal(decoded.roi?.annualHoursSaved, 2880);
  assert.equal(decoded.scope?.totalWeeks, 5);
  assert.equal(decoded.scope?.modules.length, 2);

  // Reference ID stays identical after round-trip
  const origDossier = buildProposalDossier(input);
  const restoredDossier = buildProposalDossier(decoded);
  assert.equal(restoredDossier.referenceId, origDossier.referenceId);

  // Corrupt, empty, or oversized inputs safely return null
  assert.equal(decodeShareableBriefParam(''), null);
  assert.equal(decodeShareableBriefParam('!!!invalid-base64!!!'), null);
  assert.equal(decodeShareableBriefParam(encodeShareableBriefParam({ lang: 'en', currency: 'BDT' })), null);
  assert.equal(decodeShareableBriefParam('a'.repeat(9000)), null);
});
