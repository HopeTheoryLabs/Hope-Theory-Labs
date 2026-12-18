import { formatMoney, formatMoneyRange, type DisplayCurrency } from './currency';

export type BriefLang = 'en' | 'bn';

export interface SandboxBriefSnapshot {
  scenarioId: string;
  scenarioLabel: string;
  decision: 'pending' | 'approved' | 'flagged';
  summary: string;
  capturedAt: number;
}

export interface RoiBriefSnapshot {
  presetLabel: string;
  teamSize: number;
  annualHoursSaved: number;
  annualSavingsBdt: number;
  currency: DisplayCurrency;
  workflowsCount: number;
  summary: string;
  capturedAt: number;
}

export interface ScopeBriefSnapshot {
  trackId: string;
  trackLabel: string;
  modules: string[];
  totalWeeks: number;
  minBdt: number;
  maxBdt: number;
  currency: DisplayCurrency;
  summary: string;
  capturedAt: number;
}

export interface VisitorBriefContext {
  sandbox?: SandboxBriefSnapshot;
  roi?: RoiBriefSnapshot;
  scope?: ScopeBriefSnapshot;
}

export const BRIEF_CONTEXT_STORAGE_KEY = 'htl_brief_context_v1';

export function countAttachedBriefItems(ctx: VisitorBriefContext): number {
  let count = 0;
  if (ctx.sandbox) count += 1;
  if (ctx.roi) count += 1;
  if (ctx.scope) count += 1;
  return count;
}

export function serializeBriefContext(ctx: VisitorBriefContext): string {
  return JSON.stringify(ctx);
}

export function parseBriefContext(raw: string | null): VisitorBriefContext {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: VisitorBriefContext = {};
    if (
      parsed.sandbox &&
      typeof parsed.sandbox === 'object' &&
      typeof (parsed.sandbox as SandboxBriefSnapshot).scenarioLabel === 'string' &&
      typeof (parsed.sandbox as SandboxBriefSnapshot).summary === 'string'
    ) {
      out.sandbox = parsed.sandbox as SandboxBriefSnapshot;
    }
    if (
      parsed.roi &&
      typeof parsed.roi === 'object' &&
      typeof (parsed.roi as RoiBriefSnapshot).presetLabel === 'string' &&
      typeof (parsed.roi as RoiBriefSnapshot).annualHoursSaved === 'number'
    ) {
      out.roi = parsed.roi as RoiBriefSnapshot;
    }
    if (
      parsed.scope &&
      typeof parsed.scope === 'object' &&
      typeof (parsed.scope as ScopeBriefSnapshot).trackLabel === 'string' &&
      typeof (parsed.scope as ScopeBriefSnapshot).totalWeeks === 'number'
    ) {
      out.scope = parsed.scope as ScopeBriefSnapshot;
    }
    return out;
  } catch {
    return {};
  }
}

export function composeContactNeedPrefill(
  ctx: VisitorBriefContext,
  lang: BriefLang,
): string {
  const parts: string[] = [];

  if (ctx.scope) {
    const range = formatMoneyRange(ctx.scope.minBdt, ctx.scope.maxBdt, ctx.scope.currency);
    parts.push(
      lang === 'bn'
        ? `[স্কোপ] ${ctx.scope.trackLabel} (~${ctx.scope.totalWeeks} সপ্তাহ, ${range})`
        : `[Scope] ${ctx.scope.trackLabel} (~${ctx.scope.totalWeeks} wks, ${range})`,
    );
  }

  if (ctx.roi) {
    const value = formatMoney(ctx.roi.annualSavingsBdt, ctx.roi.currency, { roundUsdTo: 50 });
    parts.push(
      lang === 'bn'
        ? `[AI ROI] ${ctx.roi.presetLabel} (${ctx.roi.teamSize} জন): ~${ctx.roi.annualHoursSaved.toLocaleString('en-US')} ঘণ্টা/বছর (${value})`
        : `[AI ROI] ${ctx.roi.presetLabel} (${ctx.roi.teamSize} ppl): ~${ctx.roi.annualHoursSaved.toLocaleString('en-US')} hrs/yr (${value})`,
    );
  }

  if (ctx.sandbox) {
    parts.push(
      lang === 'bn'
        ? `[স্যান্ডবক্স] ${ctx.sandbox.scenarioLabel} (${ctx.sandbox.decision})`
        : `[Sandbox] ${ctx.sandbox.scenarioLabel} (${ctx.sandbox.decision})`,
    );
  }

  if (parts.length === 0) return '';
  const intro =
    lang === 'bn'
      ? 'আমার নির্বাচিত ইঞ্জিনিয়ারিং তথ্য:\n'
      : 'Context from interactive tools:\n';
  return `${intro}${parts.join('\n')}`.slice(0, 480);
}

/**
 * Suggests the best-matching Contact workType option index when the user hasn't
 * manually chosen one yet.
 * Options in content/en.ts & content/bn.ts:
 *   0: AI workflow / integration
 *   1: Custom web or mobile software
 *   2: Internal operations system
 *   3: Website package (Starter / Counter / Showroom)
 *   4: Not sure yet
 */
export function inferContactWorkTypeIndex(
  ctx: VisitorBriefContext,
  optionCount: number,
): number | null {
  if (optionCount <= 0) return null;
  const clamp = (idx: number) => Math.min(optionCount - 1, Math.max(0, idx));

  if (ctx.scope) {
    if (ctx.scope.trackId === 'ai-pilot') return clamp(0);
    if (ctx.scope.trackId === 'web-app') return clamp(1);
    if (ctx.scope.trackId === 'internal-ops') return clamp(2);
    return clamp(0);
  }
  if (ctx.sandbox || ctx.roi) {
    return clamp(0);
  }
  return null;
}
