import { formatBdt } from './siteLogic';

export type DisplayCurrency = 'BDT' | 'USD';

/**
 * Transparent indicative studio conversion rate used when international visitors
 * toggle estimates from Dhaka BDT (৳) to USD ($). Actual invoices can be settled
 * in either BDT or USD per signed scope.
 */
export const INDICATIVE_BDT_PER_USD = 120;

export const CURRENCY_STORAGE_KEY = 'htl_currency';

export function convertBdtToUsd(bdtAmount: number, roundTo = 10): number {
  const safe = Number.isFinite(bdtAmount) ? Math.max(0, bdtAmount) : 0;
  const rawUsd = safe / INDICATIVE_BDT_PER_USD;
  if (roundTo <= 1) return Math.max(0, Math.round(rawUsd));
  return Math.max(0, Math.round(rawUsd / roundTo) * roundTo);
}

export function formatUsd(usdAmount: number): string {
  const safe = Number.isFinite(usdAmount) ? Math.max(0, Math.round(usdAmount)) : 0;
  return `$${safe.toLocaleString('en-US')}`;
}

export function formatMoney(
  bdtAmount: number,
  currency: DisplayCurrency,
  options?: { roundUsdTo?: number },
): string {
  if (currency === 'USD') {
    return formatUsd(convertBdtToUsd(bdtAmount, options?.roundUsdTo ?? 10));
  }
  return formatBdt(bdtAmount);
}

export function formatMoneyRange(
  minBdt: number,
  maxBdt: number,
  currency: DisplayCurrency,
  options?: { roundUsdTo?: number },
): string {
  const low = Math.min(minBdt, maxBdt);
  const high = Math.max(minBdt, maxBdt);
  const roundUsdTo = options?.roundUsdTo ?? 50;
  return `${formatMoney(low, currency, { roundUsdTo })} – ${formatMoney(high, currency, { roundUsdTo })}`;
}

/**
 * Parses a price string like "৳25,000" or "৳10,000 – ৳45,000" for optional
 * USD display without altering canonical BDT catalog copy.
 */
export function convertBdtTextToDisplay(
  bdtText: string,
  currency: DisplayCurrency,
): string {
  if (currency === 'BDT') return bdtText;
  return bdtText.replace(/৳\s*([\d,]+)/g, (_match, digits: string) => {
    const parsed = Number(digits.replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) return _match;
    const roundStep = parsed >= 10000 ? 10 : 1;
    return formatUsd(convertBdtToUsd(parsed, roundStep));
  });
}

export function readStoredCurrency(): DisplayCurrency {
  if (typeof window === 'undefined') return 'BDT';
  try {
    const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return stored === 'USD' ? 'USD' : 'BDT';
  } catch {
    return 'BDT';
  }
}

export function writeStoredCurrency(currency: DisplayCurrency): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
  } catch {
    /* ignore storage errors in restricted contexts */
  }
}
