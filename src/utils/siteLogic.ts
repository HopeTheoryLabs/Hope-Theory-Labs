import { whatsappLink } from '../content/types';

export type AppRoute =
  | '/'
  | '/approach'
  | '/services'
  | '/work'
  | '/pricing'
  | '/blog'
  | '/about'
  | '/contact'
  | '/studio'
  | '/404';

export interface ParsedRoute {
  route: AppRoute;
  workSlug: string | null;
}

export const SITE_ORIGIN = 'https://hopetheorylabs.vercel.app';

export const KNOWN_WORK_SLUGS = [
  'shonchoy',
  'rollers-republic',
  'emberfall',
  'hope-theory-labs-site',
] as const;

export const INDEXABLE_APP_ROUTES: readonly Exclude<AppRoute, '/404'>[] = [
  '/',
  '/approach',
  '/services',
  '/work',
  '/pricing',
  '/blog',
  '/about',
  '/contact',
] as const;

export const SITEMAP_ROUTES: readonly string[] = [
  '/',
  '/approach',
  '/services',
  '/work',
  ...KNOWN_WORK_SLUGS.map((slug) => `/work/${slug}`),
  '/pricing',
  '/blog',
  '/about',
  '/contact',
] as const;

export function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (clean === '/') {
    return { route: '/', workSlug: null };
  }
  if (clean.startsWith('/work/')) {
    let slug: string;
    try {
      slug = decodeURIComponent(clean.slice('/work/'.length)).trim();
    } catch {
      return { route: '/404', workSlug: null };
    }
    if ((KNOWN_WORK_SLUGS as readonly string[]).includes(slug)) {
      return { route: '/work', workSlug: slug };
    }
    return { route: '/404', workSlug: null };
  }
  if (
    clean === '/approach' ||
    clean === '/services' ||
    clean === '/work' ||
    clean === '/pricing' ||
    clean === '/blog' ||
    clean === '/about' ||
    clean === '/contact' ||
    clean === '/studio'
  ) {
    return { route: clean, workSlug: null };
  }
  return { route: '/404', workSlug: null };
}

export function normalizeRoute(pathname: string): AppRoute {
  return parseRoute(pathname).route;
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': 'Hope Theory Labs — Forward-deployed AI & software engineering | Dhaka',
  '/approach': 'Approach & Living Platform — Hope Theory Labs',
  '/services': 'Services — Hope Theory Labs',
  '/work': 'Selected Work — Hope Theory Labs',
  '/pricing': 'Services & Website Packages — Hope Theory Labs',
  '/blog': 'Studio Journal — Hope Theory Labs',
  '/about': 'About — Hope Theory Labs',
  '/contact': 'Contact — Hope Theory Labs',
  '/studio': 'Studio Leads & Briefs Dashboard — Hope Theory Labs',
  '/404': 'Page Not Found — Hope Theory Labs',
};

const WORK_SLUG_TITLES: Record<string, string> = {
  shonchoy: 'Shonchoy (সঞ্চয়) · In progress — Hope Theory Labs',
  'rollers-republic': 'Rollers Republic · Concept — Hope Theory Labs',
  emberfall: 'EMBERFALL · Shipped — Hope Theory Labs',
  'hope-theory-labs-site': 'Hope Theory Labs · Shipped — Hope Theory Labs',
};

export function getPageTitle(route: AppRoute, workSlug?: string | null): string {
  if (route === '/work' && workSlug && WORK_SLUG_TITLES[workSlug]) {
    return WORK_SLUG_TITLES[workSlug];
  }
  return ROUTE_TITLES[route] ?? ROUTE_TITLES['/'];
}

export type PhoneCart = Record<string, number>;

export function incrementPhoneItem(cart: PhoneCart, item: string): PhoneCart {
  const current = cart[item] ?? 0;
  return {
    ...cart,
    [item]: current >= 5 ? 0 : current + 1,
  };
}

export function countPhoneItems(cart: PhoneCart): number {
  return Object.values(cart).reduce((sum, qty) => sum + (qty > 0 ? qty : 0), 0);
}

export function buildPhoneWhatsAppMessage(cart: PhoneCart, fallbackMessage: string): string {
  const entries = Object.entries(cart).filter(([, qty]) => qty > 0);
  if (entries.length === 0) return fallbackMessage;
  const summary = entries.map(([name, qty]) => `${qty} × ${name}`).join(', ');
  return `Hi! I'd like to order: ${summary}. Cash on delivery.`;
}

export function buildPhoneWhatsAppHref(cart: PhoneCart, fallbackMessage: string): string {
  const msg = buildPhoneWhatsAppMessage(cart, fallbackMessage);
  return `${whatsappLink}?text=${encodeURIComponent(msg)}`;
}

export type PackageName = 'Starter' | 'Counter' | 'Showroom';

export interface PackageBreakdown {
  tierName: PackageName;
  baseBdt: number;
  effectiveBdt: number;
  isFoundingApplied: boolean;
  deposit50Bdt: number;
  approval25Bdt: number;
  launch25Bdt: number;
  deliverySummary: string;
  whatsappHref: string;
}

const PACKAGE_PRICES: Record<PackageName, { base: number; delivery: string }> = {
  Starter: { base: 10000, delivery: 'About 5 days · 1 revision round · 15 days support' },
  Counter: { base: 25000, delivery: 'About 2 weeks · 2 revision rounds · 30 days of fixes free' },
  Showroom: { base: 45000, delivery: 'About 3–4 weeks · 3 revision rounds · 60 days support' },
};

export function calculatePackageBreakdown(
  tierName: PackageName,
  options: { foundingOffer?: boolean; atCostDomain?: boolean; monthlyCare?: boolean } = {},
): PackageBreakdown {
  const spec = PACKAGE_PRICES[tierName];
  const isFoundingApplied = tierName === 'Counter' && Boolean(options.foundingOffer);
  const effectiveBdt = isFoundingApplied ? 15000 : spec.base;
  const deposit50Bdt = Math.round(effectiveBdt * 0.5);
  const approval25Bdt = Math.round(effectiveBdt * 0.25);
  const launch25Bdt = effectiveBdt - deposit50Bdt - approval25Bdt;

  const extras: string[] = [];
  if (options.atCostDomain) extras.push('domain & hosting at cost');
  if (options.monthlyCare) extras.push('monthly care inquiry');
  const note = extras.length > 0 ? ` Extras: ${extras.join(', ')}.` : '';
  const message = `Hi Hope Theory Labs, I'm interested in the ${tierName} package (৳${effectiveBdt.toLocaleString('en-US')}${
    isFoundingApplied ? ' — Founding client offer' : ''
  }).${note}`;

  return {
    tierName,
    baseBdt: spec.base,
    effectiveBdt,
    isFoundingApplied,
    deposit50Bdt,
    approval25Bdt,
    launch25Bdt,
    deliverySummary: spec.delivery,
    whatsappHref: `${whatsappLink}?text=${encodeURIComponent(message)}`,
  };
}

export function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString('en-US')}`;
}

export interface ContactBriefValidation {
  valid: boolean;
  errors: {
    name?: string;
    contact?: string;
    need?: string;
  };
}

const CONTACT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CONTACT_PHONE_RE = /^\+?[\d][\d\s()-]{6,19}$/;

export function isValidClientContact(value: string): boolean {
  const trimmed = value.trim();
  return CONTACT_EMAIL_RE.test(trimmed) || CONTACT_PHONE_RE.test(trimmed);
}

export function isSafeExternalUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateContactBrief(
  name: string,
  need: string,
  contact?: string,
  lang: 'en' | 'bn' = 'en',
): ContactBriefValidation {
  const isBn = lang === 'bn';
  const errors: ContactBriefValidation['errors'] = {};
  if (name.trim().length < 2) {
    errors.name = isBn ? 'অনুগ্রহ করে আপনার নাম লিখুন।' : 'Please tell us your name.';
  }
  if (contact !== undefined && !isValidClientContact(contact)) {
    errors.contact = isBn
      ? 'অনুগ্রহ করে একটি সঠিক WhatsApp নম্বর বা ইমেইল দিন।'
      : 'Please enter a valid WhatsApp number or email address.';
  }
  if (need.trim().length < 5) {
    errors.need = isBn
      ? 'অনুগ্রহ করে আপনার লক্ষ্য বা প্রজেক্টের সংক্ষিপ্ত বিবরণ লিখুন।'
      : 'Please tell us what you want it to achieve.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildContactWhatsAppHref(
  name: string,
  need: string,
  options?: { workType?: string; timeframe?: string; contact?: string },
): string {
  const cleanName = name.trim() || 'a visitor';
  const cleanNeed = need.trim();
  const parts = [`Hi Hope Theory Labs, I'm ${cleanName}.`];
  if (options?.workType && options.workType !== 'Not sure yet') {
    parts.push(`Work: ${options.workType}.`);
  }
  if (cleanNeed) {
    parts.push(`Goal: ${cleanNeed}`);
  }
  if (options?.timeframe) {
    parts.push(`Timeline: ${options.timeframe}.`);
  }
  if (options?.contact?.trim()) {
    parts.push(`Contact: ${options.contact.trim()}.`);
  }
  return `${whatsappLink}?text=${encodeURIComponent(parts.join(' '))}`;
}
