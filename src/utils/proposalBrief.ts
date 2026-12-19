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
