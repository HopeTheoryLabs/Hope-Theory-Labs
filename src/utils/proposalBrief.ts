import { formatMoney, formatMoneyRange, type DisplayCurrency } from './currency';

const CANONICAL_WHATSAPP_NUMBER = '8801718463471';

export type ProposalLang = 'en' | 'bn';

export interface ProposalRoiWorkflowRow {
  label: string;
  annualHoursSaved: number;
  annualSavingsBdt: number;
  sharePercent: number;
}

export interface ProposalRoiInput {
  presetLabel: string;
  teamSize: number;
  weeklyManualHours?: number;
  adoptionPaceLabel?: string;
  annualHoursSaved: number;
  monthlyHoursSaved?: number;
  fteEquivalent?: number;
  annualSavingsBdt: number;
  monthlySavingsBdt?: number;
  engineeringHours?: number;
  opsHours?: number;
  workflows?: ProposalRoiWorkflowRow[];
}

export interface ProposalScopePhaseRow {
  weekSpan: string;
  title: string;
  deliverable: string;
}

export interface ProposalScopeInput {
  trackLabel: string;
  paceLabel?: string;
  totalWeeks: number;
  minBdt: number;
  maxBdt: number;
  deposit50MinBdt?: number;
  deposit50MaxBdt?: number;
  approval25MinBdt?: number;
  approval25MaxBdt?: number;
  launch25MinBdt?: number;
  launch25MaxBdt?: number;
  modules: string[];
  phases?: ProposalScopePhaseRow[];
}

export interface ProposalBriefInput {
  lang: ProposalLang;
  currency: DisplayCurrency;
  preparedFor?: string;
  roi?: ProposalRoiInput | null;
  scope?: ProposalScopeInput | null;
  sandbox?: { scenarioLabel: string; decision: string } | null;
  generatedAt?: Date;
}

export interface ProposalKpiItem {
  label: string;
  value: string;
}

export interface ExecutiveProposalDossier {
  referenceId: string;
  dateIso: string;
  dateLabel: string;
  lang: ProposalLang;
  currency: DisplayCurrency;
  preparedFor: string;
  title: string;
  subtitle: string;
  executiveSummary: string;
  kpis: ProposalKpiItem[];
  roi: ProposalRoiInput | null;
  scope: ProposalScopeInput | null;
  sandbox: { scenarioLabel: string; decision: string } | null;
  guarantees: string[];
  kickoffSteps: string[];
  whatsappHref: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRefId(date: Date, seedText: string): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = (hash * 31 + seedText.charCodeAt(i)) % 9999;
  }
  const code = String(1000 + (Math.abs(hash) % 9000));
  return `HTL-${y}${m}${d}-${code}`;
}

export function buildProposalDossier(input: ProposalBriefInput): ExecutiveProposalDossier {
  const { lang, currency } = input;
  const isBn = lang === 'bn';
  const now = input.generatedAt ?? new Date();
  const dateIso = now.toISOString().slice(0, 10);
  const dateLabel = now.toLocaleDateString(isBn ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const preparedFor =
    input.preparedFor?.trim() || (isBn ? 'আপনার ইঞ্জিনিয়ারিং ও অপারেশনস টিম' : 'Your Engineering & Operations Team');

  const roi = input.roi ?? null;
  const scope = input.scope ?? null;
  const sandbox = input.sandbox ?? null;

  const seed = `${preparedFor}|${roi?.annualHoursSaved ?? 0}|${scope?.trackLabel ?? ''}|${scope?.totalWeeks ?? 0}`;
  const referenceId = formatRefId(now, seed);

  const kpis: ProposalKpiItem[] = [];
  if (roi) {
    kpis.push({
      label: isBn ? 'বার্ষিক সাশ্রয়কৃত সময়' : 'Annual Hours Reclaimed',
      value: `${roi.annualHoursSaved.toLocaleString('en-US')} ${isBn ? 'ঘণ্টা/বছর' : 'hrs/yr'}`,
    });
    kpis.push({
      label: isBn ? 'আনুমানিক বার্ষিক মূল্য' : 'Estimated Annual Value',
      value: formatMoney(roi.annualSavingsBdt, currency, { roundUsdTo: 50 }),
    });
    if (typeof roi.fteEquivalent === 'number') {
      kpis.push({
        label: isBn ? 'মুক্ত সক্ষমতা' : 'Capacity Freed',
        value: `${roi.fteEquivalent.toFixed(1)} FTE`,
      });
    }
  }

  if (scope) {
    kpis.push({
      label: isBn ? 'আনুমানিক বিনিয়োগ রেঞ্জ' : 'Indicative Scope Range',
      value: formatMoneyRange(scope.minBdt, scope.maxBdt, currency),
    });
    kpis.push({
      label: isBn ? 'সম্ভাব্য সময়সীমা' : 'Sprint Timeline',
      value: `${scope.totalWeeks} ${isBn ? 'সপ্তাহ' : 'weeks'}`,
    });
  }

  if (kpis.length === 0) {
    kpis.push(
      { label: isBn ? 'পেমেন্ট কাঠামো' : 'Milestone Billing', value: '50 / 25 / 25' },
      { label: isBn ? 'সোর্স কোড মালিকানা' : 'Client IP Ownership', value: '100%' },
    );
  }

  const summaryParts: string[] = [];
  if (roi) {
    summaryParts.push(
      isBn
        ? `${roi.presetLabel} (${roi.teamSize} জন) মডেলে বছরে আনুমানিক ${roi.annualHoursSaved.toLocaleString('en-US')} ঘণ্টা (${formatMoney(roi.annualSavingsBdt, currency, { roundUsdTo: 50 })}) সাশ্রয়ের সুযোগ চিহ্নিত হয়েছে।`
        : `For ${roi.presetLabel} (${roi.teamSize} people), modeled Gemini AI & Workspace automation reclaims ~${roi.annualHoursSaved.toLocaleString('en-US')} hrs/year (~${formatMoney(roi.annualSavingsBdt, currency, { roundUsdTo: 50 })} annual capacity value).`,
    );
  }
  if (scope) {
    summaryParts.push(
      isBn
        ? `প্রস্তাবিত ট্র্যাক: ${scope.trackLabel} (${scope.totalWeeks} সপ্তাহ, আনুমানিক ${formatMoneyRange(scope.minBdt, scope.maxBdt, currency)})।`
        : `Proposed delivery track: ${scope.trackLabel} over ~${scope.totalWeeks} weeks (${formatMoneyRange(scope.minBdt, scope.maxBdt, currency)} indicative range).`,
    );
  }
  if (sandbox) {
    summaryParts.push(
      isBn
        ? `যাচাইকৃত ওয়ার্কফ্লো স্যান্ডবক্স: ${sandbox.scenarioLabel} (${sandbox.decision})।`
        : `Validated workflow sandbox scenario: ${sandbox.scenarioLabel} (${sandbox.decision}).`,
    );
  }
  if (summaryParts.length === 0) {
    summaryParts.push(
      isBn
        ? 'Hope Theory Labs-এর ফরওয়ার্ড-ডিপ্লয়েড ইঞ্জিনিয়ারিং ও কাস্টম AI ইন্টিগ্রেশন প্রস্তাবনা ব্রিফ।'
        : 'Forward-deployed engineering and custom AI integration executive brief prepared by Hope Theory Labs, Dhaka.',
    );
  }

  const guarantees = isBn
    ? [
        '১০০% সোর্স কোড, GitHub রিপোজিটরি, ডোমেইন ও ক্লাউড অ্যাকাউন্ট মালিকানা প্রথম দিন থেকেই আপনার।',
        '৫০% শুরুতে · ২৫% স্টেজিং অনুমোদনে · ২৫% প্রোডাকশন লঞ্চে — কোনো লুকানো চার্জ নেই।',
        'সরাসরি সিনিয়র ইঞ্জিনিয়ারদের সাথে কাজ; গুরুত্বপূর্ণ AI অ্যাকশনে মানুষের অনুমোদন বিল্ট-ইন।',
      ]
    : [
        '100% client ownership of GitHub repositories, domains, cloud accounts, and API keys from day one.',
        'Transparent 50% kickoff / 25% staging approval / 25% production launch milestone billing.',
        'Direct builder-to-builder collaboration with Fahad Ibrahim and our Dhaka engineering team—zero account layers.',
      ];

  const kickoffSteps = isBn
    ? [
        '২৫ মিনিটের ডিসকভারি ও ওয়ার্কফ্লো রিভিউ কল (WhatsApp বা Google Meet)।',
        'লিখিত স্থির-মাইলস্টোন স্কোপ ডকুমেন্ট ও আর্কিটেকচার ব্লুপ্রিন্ট অনুমোদন।',
        'প্রথম সপ্তাহেই আপনার বাস্তব টুল ও ডেটায় কার্যকর প্রুফ-অব-ভ্যালু পাইলট শুরু।',
      ]
    : [
        '25-minute technical discovery call to inspect real workflows, data sources, and guardrails.',
        'Written fixed-milestone scope specification and system architecture sign-off.',
        'Week 1 build kickoff on a live proof-of-value pilot integrated with your real operational tools.',
      ];

  const whatsappText = isBn
    ? `আসসালামু আলাইকুম Hope Theory Labs, আমি এক্সিকিউটিভ ব্রিফ (${referenceId}) প্রস্তুত করেছি — ${summaryParts.join(' ')} আসুন একটি ডিসকভারি কল ঠিক করি।`
    : `Hi Hope Theory Labs, I generated Executive Proposal Brief ${referenceId} for ${preparedFor}: ${summaryParts.join(' ')} Let's schedule a 25-min discovery call.`;

  return {
    referenceId,
    dateIso,
    dateLabel,
    lang,
    currency,
    preparedFor,
    title: isBn
      ? 'এক্সিকিউটিভ ইঞ্জিনিয়ারিং ও AI প্রস্তাবনা ব্রিফ'
      : 'Executive Engineering & AI Proposal Brief',
    subtitle: isBn
      ? 'Hope Theory Labs · ফরওয়ার্ড-ডিপ্লয়েড ইঞ্জিনিয়ারিং · ঢাকা, বাংলাদেশ'
      : 'Hope Theory Labs · Forward-Deployed Engineering · Dhaka, Bangladesh',
    executiveSummary: summaryParts.join(' '),
    kpis,
    roi,
    scope,
    sandbox,
    guarantees,
    kickoffSteps,
    whatsappHref: `https://wa.me/${CANONICAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`,
  };
}

export function buildProposalFilename(dossier: ExecutiveProposalDossier, ext: 'md' | 'html'): string {
  const safeRef = dossier.referenceId.toLowerCase().replace(/[^a-z0-9-]/g, '');
  return `hope-theory-labs-brief-${safeRef}.${ext}`;
}

export function buildProposalMarkdown(dossier: ExecutiveProposalDossier): string {
  const isBn = dossier.lang === 'bn';
  const lines: string[] = [
    `# ${dossier.title}`,
    `_${dossier.subtitle}_`,
    '',
    `- **${isBn ? 'রেফারেন্স' : 'Reference'}:** ${dossier.referenceId}`,
    `- **${isBn ? 'তারিখ' : 'Date'}:** ${dossier.dateLabel}`,
    `- **${isBn ? 'প্রস্তুত করা হয়েছে' : 'Prepared for'}:** ${dossier.preparedFor}`,
    '',
    `## ${isBn ? 'সংক্ষিপ্ত সারসংক্ষেপ' : 'Executive Summary'}`,
    dossier.executiveSummary,
    '',
    `## ${isBn ? 'মূল সূচকসমূহ' : 'Key Modeled Metrics'}`,
    ...dossier.kpis.map((k) => `- **${k.label}:** ${k.value}`),
    '',
  ];

  if (dossier.roi) {
    lines.push(`## ${isBn ? 'AI ROI ও সক্ষমতা বিশ্লেষণ' : 'AI ROI & Capacity Breakdown'}`);
    lines.push(
      `- ${isBn ? 'টিম প্রোফাইল' : 'Team profile'}: ${dossier.roi.presetLabel} (${dossier.roi.teamSize} ${isBn ? 'জন' : 'people'})`,
    );
    if (dossier.roi.workflows && dossier.roi.workflows.length > 0) {
      lines.push('');
      for (const wf of dossier.roi.workflows) {
        lines.push(
          `- **${wf.label}:** ${wf.annualHoursSaved.toLocaleString('en-US')} ${isBn ? 'ঘণ্টা/বছর' : 'hrs/yr'} · ${formatMoney(wf.annualSavingsBdt, dossier.currency, { roundUsdTo: 10 })} (${wf.sharePercent}%)`,
        );
      }
    }
    lines.push('');
  }

  if (dossier.scope) {
    lines.push(`## ${isBn ? 'প্রস্তাবিত স্কোপ ও স্প্রিন্ট রোডম্যাপ' : 'Proposed Scope & Sprint Roadmap'}`);
    lines.push(
      `- **${isBn ? 'ট্র্যাক' : 'Track'}:** ${dossier.scope.trackLabel}${dossier.scope.paceLabel ? ` (${dossier.scope.paceLabel})` : ''}`,
    );
    lines.push(
      `- **${isBn ? 'সময়সীমা' : 'Timeline'}:** ${dossier.scope.totalWeeks} ${isBn ? 'সপ্তাহ' : 'weeks'}`,
    );
    lines.push(
      `- **${isBn ? 'আনুমানিক বিনিয়োগ' : 'Indicative investment'}:** ${formatMoneyRange(dossier.scope.minBdt, dossier.scope.maxBdt, dossier.currency)}`,
    );
    if (dossier.scope.modules.length > 0) {
      lines.push(`- **${isBn ? 'মডিউলসমূহ' : 'Modules'}:** ${dossier.scope.modules.join(', ')}`);
    }
    if (dossier.scope.phases && dossier.scope.phases.length > 0) {
      lines.push('');
      for (const p of dossier.scope.phases) {
        lines.push(`- **${p.weekSpan} — ${p.title}:** ${p.deliverable}`);
      }
    }
    lines.push('');
  }

  lines.push(`## ${isBn ? 'ইঞ্জিনিয়ারিং নিশ্চয়তা' : 'Studio Operating Guarantees'}`);
  for (const g of dossier.guarantees) {
    lines.push(`- ${g}`);
  }
  lines.push('');
  lines.push(`## ${isBn ? 'পরবর্তী ধাপ' : 'Recommended Next Steps'}`);
  dossier.kickoffSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. ${step}`);
  });
  lines.push('');
  lines.push('---');
  lines.push(`Hope Theory Labs · Dhaka, Bangladesh · hopetheorylabs@gmail.com · WhatsApp: +880 1718-463471`);

  return lines.join('\n');
}

export function buildProposalHtmlDocument(dossier: ExecutiveProposalDossier): string {
  const isBn = dossier.lang === 'bn';
  const kpiCardsHtml = dossier.kpis
    .map(
      (k) =>
        `<div class="kpi"><span>${escapeHtml(k.label)}</span><strong>${escapeHtml(k.value)}</strong></div>`,
    )
    .join('');

  const roiSectionHtml = dossier.roi
    ? `<section>
        <h2>${escapeHtml(isBn ? 'AI ROI ও সক্ষমতা বিশ্লেষণ' : 'AI ROI & Capacity Breakdown')}</h2>
        <p>${escapeHtml(dossier.roi.presetLabel)} · ${dossier.roi.teamSize} ${escapeHtml(isBn ? 'জন' : 'team members')}${dossier.roi.adoptionPaceLabel ? ` · ${escapeHtml(dossier.roi.adoptionPaceLabel)}` : ''}</p>
        ${
          dossier.roi.workflows && dossier.roi.workflows.length > 0
            ? `<table><thead><tr><th>${escapeHtml(isBn ? 'ওয়ার্কফ্লো' : 'Workflow')}</th><th>${escapeHtml(isBn ? 'ঘণ্টা/বছর' : 'Hours/yr')}</th><th>${escapeHtml(isBn ? 'মূল্য' : 'Est. Value')}</th><th>${escapeHtml(isBn ? 'অংশ' : 'Share')}</th></tr></thead><tbody>${dossier.roi.workflows
                .map(
                  (w) =>
                    `<tr><td>${escapeHtml(w.label)}</td><td>${w.annualHoursSaved.toLocaleString('en-US')}</td><td>${escapeHtml(formatMoney(w.annualSavingsBdt, dossier.currency, { roundUsdTo: 10 }))}</td><td>${w.sharePercent}%</td></tr>`,
                )
                .join('')}</tbody></table>`
            : ''
        }
      </section>`
    : '';

  const scopeSectionHtml = dossier.scope
    ? `<section>
        <h2>${escapeHtml(isBn ? 'প্রস্তাবিত স্কোপ ও স্প্রিন্ট রোডম্যাপ' : 'Proposed Scope & Sprint Roadmap')}</h2>
        <p><strong>${escapeHtml(dossier.scope.trackLabel)}</strong> · ${dossier.scope.totalWeeks} ${escapeHtml(isBn ? 'সপ্তাহ' : 'weeks')} · ${escapeHtml(formatMoneyRange(dossier.scope.minBdt, dossier.scope.maxBdt, dossier.currency))}</p>
        ${
          dossier.scope.modules.length > 0
            ? `<p class="muted">${escapeHtml(isBn ? 'নির্বাচিত মডিউল: ' : 'Included modules: ')}${escapeHtml(dossier.scope.modules.join(' · '))}</p>`
            : ''
        }
        ${
          dossier.scope.phases && dossier.scope.phases.length > 0
            ? `<table><thead><tr><th>${escapeHtml(isBn ? 'সপ্তাহ' : 'Window')}</th><th>${escapeHtml(isBn ? 'ধাপ' : 'Phase')}</th><th>${escapeHtml(isBn ? 'ডেলিভারেবল' : 'Deliverable')}</th></tr></thead><tbody>${dossier.scope.phases
                .map(
                  (p) =>
                    `<tr><td>${escapeHtml(p.weekSpan)}</td><td><strong>${escapeHtml(p.title)}</strong></td><td>${escapeHtml(p.deliverable)}</td></tr>`,
                )
                .join('')}</tbody></table>`
            : ''
        }
      </section>`
    : '';

  return `<!doctype html>
<html lang="${dossier.lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(dossier.title)} — ${escapeHtml(dossier.referenceId)}</title>
  <style>
    :root { --bg: #f6f3ec; --paper: #ffffff; --ink: #14161b; --muted: #4b5362; --brass: #8c631c; --line: rgba(20,22,27,0.14); }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 40px 24px; background: var(--bg); color: var(--ink); font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.6; }
    .sheet { max-width: 820px; margin: 0 auto; background: var(--paper); border: 1px solid var(--line); padding: 44px 48px; }
    header { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 24px; border-bottom: 1px solid var(--line); }
    .eyebrow { margin: 0 0 8px; color: var(--brass); font: 600 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.14em; text-transform: uppercase; }
    h1 { margin: 0; font-family: Georgia, "Times New Roman", serif; font-size: 30px; font-weight: 500; line-height: 1.15; }
    .meta { text-align: right; font: 500 11.5px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--muted); white-space: nowrap; }
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 14px; margin: 24px 0; }
    .kpi { padding: 14px 16px; background: var(--bg); border: 1px solid var(--line); }
    .kpi span { display: block; font: 500 10.5px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); }
    .kpi strong { display: block; margin-top: 6px; font-size: 20px; font-variant-numeric: tabular-nums; color: var(--ink); }
    section { margin-top: 26px; padding-top: 20px; border-top: 1px solid var(--line); }
    h2 { margin: 0 0 10px; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
    p { margin: 0 0 10px; font-size: 14.5px; color: var(--ink); }
    .muted { color: var(--muted); font-size: 13.5px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13.5px; font-variant-numeric: tabular-nums; }
    th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--line); }
    th { font: 600 10.5px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); }
    ul, ol { margin: 8px 0 0; padding-left: 20px; font-size: 14px; }
    li { margin-bottom: 6px; }
    footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; font: 500 11px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--muted); }
    @media print { body { background: #fff; padding: 0; } .sheet { border: 0; padding: 0; max-width: none; } }
  </style>
</head>
<body>
  <article class="sheet">
    <header>
      <div>
        <p class="eyebrow">${escapeHtml(dossier.subtitle)}</p>
        <h1>${escapeHtml(dossier.title)}</h1>
        <p class="muted" style="margin-top:8px;">${escapeHtml(isBn ? 'প্রস্তুত করা হয়েছে: ' : 'Prepared for: ')}<strong>${escapeHtml(dossier.preparedFor)}</strong></p>
      </div>
      <div class="meta">
        <div>${escapeHtml(dossier.referenceId)}</div>
        <div>${escapeHtml(dossier.dateLabel)}</div>
        <div>${escapeHtml(dossier.currency)}</div>
      </div>
    </header>
    <div class="kpis">${kpiCardsHtml}</div>
    <section>
      <h2>${escapeHtml(isBn ? 'সংক্ষিপ্ত সারসংক্ষেপ' : 'Executive Summary')}</h2>
      <p>${escapeHtml(dossier.executiveSummary)}</p>
    </section>
    ${roiSectionHtml}
    ${scopeSectionHtml}
    <section>
      <h2>${escapeHtml(isBn ? 'ইঞ্জিনিয়ারিং নিশ্চয়তা' : 'Studio Operating Guarantees')}</h2>
      <ul>${dossier.guarantees.map((g) => `<li>${escapeHtml(g)}</li>`).join('')}</ul>
    </section>
    <section>
      <h2>${escapeHtml(isBn ? 'পরবর্তী ধাপ' : 'Recommended Next Steps')}</h2>
      <ol>${dossier.kickoffSteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>
    </section>
    <footer>
      <span>Hope Theory Labs · Dhaka, Bangladesh</span>
      <span>hopetheorylabs@gmail.com · WhatsApp +880 1718-463471</span>
    </footer>
  </article>
</body>
</html>`;
}

const MAX_ENCODED_BRIEF_LEN = 8000;

interface CompactSharePayload {
  v: 1;
  l: ProposalLang;
  c: DisplayCurrency;
  p?: string;
  d?: string;
  r?: ProposalRoiInput;
  s?: ProposalScopeInput;
  x?: { scenarioLabel: string; decision: string };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(raw: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  const padded = raw.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (raw.length % 4)) % 4);
  try {
    if (typeof atob === 'function') {
      const binary = atob(padded);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        out[i] = binary.charCodeAt(i);
      }
      return out;
    }
    return new Uint8Array(Buffer.from(padded, 'base64'));
  } catch {
    return null;
  }
}

function clampStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function clampNum(value: unknown, min: number, max: number, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function encodeShareableBriefParam(input: ProposalBriefInput): string {
  const payload: CompactSharePayload = {
    v: 1,
    l: input.lang === 'bn' ? 'bn' : 'en',
    c: input.currency === 'USD' ? 'USD' : 'BDT',
  };

  const prepared = clampStr(input.preparedFor, 80);
  if (prepared) payload.p = prepared;

  if (input.generatedAt instanceof Date && !Number.isNaN(input.generatedAt.getTime())) {
    payload.d = input.generatedAt.toISOString().slice(0, 10);
  }

  if (input.roi) {
    payload.r = {
      presetLabel: clampStr(input.roi.presetLabel, 80),
      teamSize: Math.round(clampNum(input.roi.teamSize, 1, 5000, 10)),
      annualHoursSaved: Math.round(clampNum(input.roi.annualHoursSaved, 0, 5_000_000, 0)),
      annualSavingsBdt: Math.round(clampNum(input.roi.annualSavingsBdt, 0, 500_000_000, 0)),
      ...(typeof input.roi.fteEquivalent === 'number'
        ? { fteEquivalent: Number(clampNum(input.roi.fteEquivalent, 0, 500, 0).toFixed(1)) }
        : {}),
      ...(input.roi.adoptionPaceLabel
        ? { adoptionPaceLabel: clampStr(input.roi.adoptionPaceLabel, 40) }
        : {}),
      ...(Array.isArray(input.roi.workflows) && input.roi.workflows.length > 0
        ? {
            workflows: input.roi.workflows.slice(0, 6).map((wf) => ({
              label: clampStr(wf.label, 80),
              annualHoursSaved: Math.round(clampNum(wf.annualHoursSaved, 0, 5_000_000, 0)),
              annualSavingsBdt: Math.round(clampNum(wf.annualSavingsBdt, 0, 500_000_000, 0)),
              sharePercent: Math.round(clampNum(wf.sharePercent, 0, 100, 0)),
            })),
          }
        : {}),
    };
  }

  if (input.scope) {
    payload.s = {
      trackLabel: clampStr(input.scope.trackLabel, 80),
      ...(input.scope.paceLabel ? { paceLabel: clampStr(input.scope.paceLabel, 40) } : {}),
      totalWeeks: Math.round(clampNum(input.scope.totalWeeks, 1, 104, 4)),
      minBdt: Math.round(clampNum(input.scope.minBdt, 0, 500_000_000, 0)),
      maxBdt: Math.round(clampNum(input.scope.maxBdt, 0, 500_000_000, 0)),
      modules: Array.isArray(input.scope.modules)
        ? input.scope.modules.slice(0, 10).map((m) => clampStr(m, 60)).filter(Boolean)
        : [],
      ...(Array.isArray(input.scope.phases) && input.scope.phases.length > 0
        ? {
            phases: input.scope.phases.slice(0, 8).map((ph) => ({
              weekSpan: clampStr(ph.weekSpan, 24),
              title: clampStr(ph.title, 70),
              deliverable: clampStr(ph.deliverable, 120),
            })),
          }
        : {}),
    };
  }

  if (input.sandbox) {
    payload.x = {
      scenarioLabel: clampStr(input.sandbox.scenarioLabel, 80),
      decision: clampStr(input.sandbox.decision, 60),
    };
  }

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeShareableBriefParam(raw: string | null | undefined): ProposalBriefInput | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_ENCODED_BRIEF_LEN) return null;

  const bytes = base64UrlToBytes(trimmed);
  if (!bytes) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;
  if (obj.v !== 1) return null;

  const lang: ProposalLang = obj.l === 'bn' ? 'bn' : 'en';
  const currency: DisplayCurrency = obj.c === 'USD' ? 'USD' : 'BDT';
  const preparedFor = clampStr(obj.p, 80) || undefined;

  let generatedAt: Date | undefined;
  if (typeof obj.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.d)) {
    const dt = new Date(`${obj.d}T12:00:00.000Z`);
    if (!Number.isNaN(dt.getTime())) generatedAt = dt;
  }

  let roi: ProposalRoiInput | null = null;
  if (obj.r && typeof obj.r === 'object') {
    const r = obj.r as Record<string, unknown>;
    const presetLabel = clampStr(r.presetLabel, 80);
    if (presetLabel) {
      roi = {
        presetLabel,
        teamSize: Math.round(clampNum(r.teamSize, 1, 5000, 10)),
        annualHoursSaved: Math.round(clampNum(r.annualHoursSaved, 0, 5_000_000, 0)),
        annualSavingsBdt: Math.round(clampNum(r.annualSavingsBdt, 0, 500_000_000, 0)),
        ...(typeof r.fteEquivalent === 'number'
          ? { fteEquivalent: Number(clampNum(r.fteEquivalent, 0, 500, 0).toFixed(1)) }
          : {}),
        ...(typeof r.adoptionPaceLabel === 'string' && r.adoptionPaceLabel.trim()
          ? { adoptionPaceLabel: clampStr(r.adoptionPaceLabel, 40) }
          : {}),
        ...(Array.isArray(r.workflows)
          ? {
              workflows: r.workflows
                .slice(0, 6)
                .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === 'object'))
                .map((w) => ({
                  label: clampStr(w.label, 80),
                  annualHoursSaved: Math.round(clampNum(w.annualHoursSaved, 0, 5_000_000, 0)),
                  annualSavingsBdt: Math.round(clampNum(w.annualSavingsBdt, 0, 500_000_000, 0)),
                  sharePercent: Math.round(clampNum(w.sharePercent, 0, 100, 0)),
                }))
                .filter((w) => Boolean(w.label)),
            }
          : {}),
      };
    }
  }

  let scope: ProposalScopeInput | null = null;
  if (obj.s && typeof obj.s === 'object') {
    const s = obj.s as Record<string, unknown>;
    const trackLabel = clampStr(s.trackLabel, 80);
    if (trackLabel) {
      scope = {
        trackLabel,
        ...(typeof s.paceLabel === 'string' && s.paceLabel.trim()
          ? { paceLabel: clampStr(s.paceLabel, 40) }
          : {}),
        totalWeeks: Math.round(clampNum(s.totalWeeks, 1, 104, 4)),
        minBdt: Math.round(clampNum(s.minBdt, 0, 500_000_000, 0)),
        maxBdt: Math.round(clampNum(s.maxBdt, 0, 500_000_000, 0)),
        modules: Array.isArray(s.modules)
          ? s.modules.slice(0, 10).map((m) => clampStr(m, 60)).filter(Boolean)
          : [],
        ...(Array.isArray(s.phases)
          ? {
              phases: s.phases
                .slice(0, 8)
                .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
                .map((p) => ({
                  weekSpan: clampStr(p.weekSpan, 24),
                  title: clampStr(p.title, 70),
                  deliverable: clampStr(p.deliverable, 120),
                }))
                .filter((p) => Boolean(p.title)),
            }
          : {}),
      };
    }
  }

  let sandbox: { scenarioLabel: string; decision: string } | null = null;
  if (obj.x && typeof obj.x === 'object') {
    const x = obj.x as Record<string, unknown>;
    const scenarioLabel = clampStr(x.scenarioLabel, 80);
    const decision = clampStr(x.decision, 60);
    if (scenarioLabel && decision) {
      sandbox = { scenarioLabel, decision };
    }
  }

  if (!roi && !scope && !sandbox) return null;

  return {
    lang,
    currency,
    preparedFor,
    generatedAt,
    roi,
    scope,
    sandbox,
  };
}

export function buildShareableBriefUrl(
  input: ProposalBriefInput,
  origin?: string,
): string {
  const baseOrigin = (
    origin ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://hopetheorylabs.vercel.app')
  ).replace(/\/+$/, '');
  const encoded = encodeShareableBriefParam(input);
  return `${baseOrigin}/?brief=${encoded}`;
}

