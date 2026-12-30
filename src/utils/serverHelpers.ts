import { en } from '../content/en';
import { parseRoute, type AppRoute } from './siteLogic';

export interface RouteSeoMetadata {
  status: 200 | 404;
  route: AppRoute;
  title: string;
  description: string;
  canonicalPath: string;
  canonicalUrl: string;
  ogImage: string;
  jsonLd: Record<string, unknown>;
}

const ROUTE_DESCRIPTIONS: Record<AppRoute, string> = {
  '/': 'Hope Theory Labs is an AI-first studio in Dhaka. Explore a retail order example or request a 15-minute conversation.',
  '/approach':
    'How Hope Theory Labs works — from digital foundation to connected intelligence and our five-step forward-deployed engineering workflow.',
  '/services':
    'Six engineering capabilities from Hope Theory Labs: Forward-deployed engineering, custom web & mobile apps, AI integration, enterprise data systems, AI Audit, and managed engineering.',
  '/work':
    'Honest case studies from Hope Theory Labs — Verba live voice interpreter, Shonchoy retail operations, Rollers Republic mobile commerce concept, EMBERFALL browser game, and our studio platform.',
  '/verba':
    'Verba by Hope Theory Labs — live voice interpretation for hotels, guesthouses, tour operators, and hospitality teams across 19 languages with Face-to-Face Counter Mode and offline phrasebooks.',
  '/pricing':
    'Scoped bespoke AI and software engineering alongside transparent fixed-price Taka website packages (Starter ৳10,000, Counter ৳25,000, Showroom ৳45,000) with a 50/25/25 milestone estimator.',
  '/blog':
    'Practical studio journal and engineering notes from Hope Theory Labs on AI workflows, legacy systems integration, transparent pricing, and mobile commerce in Dhaka.',
  '/about':
    'Meet Hope Theory Labs, an AI-first studio in Dhaka offering software engineering and integrations.',
  '/contact':
    'Start a conversation with Hope Theory Labs on WhatsApp, email, or a scoped brief. Direct access to engineers in Dhaka, Bangladesh.',
  '/studio':
    'Authenticated Hope Theory Labs workspace for saving scoped project briefs and managing incoming Dhaka studio leads.',
  '/404':
    'The page you requested could not be found on Hope Theory Labs. Return home or browse services, work, and pricing.',
};

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': 'Hope Theory Labs — AI-first studio & software engineering | Dhaka',
  '/approach': 'Approach & Living Platform — Hope Theory Labs',
  '/services': 'Services — Hope Theory Labs',
  '/work': 'Selected Work — Hope Theory Labs',
  '/verba': 'Verba — Live Voice Interpreter for Hospitality & Tourism | Hope Theory Labs',
  '/pricing': 'Services & Website Packages — Hope Theory Labs',
  '/blog': 'Studio Journal — Hope Theory Labs',
  '/about': 'About — Hope Theory Labs',
  '/contact': 'Contact — Hope Theory Labs',
  '/studio': 'Studio Leads & Briefs Dashboard — Hope Theory Labs',
  '/404': 'Page Not Found — Hope Theory Labs',
};

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function resolveRouteSeo(pathname: string, origin = 'https://hopetheorylabs.vercel.app'): RouteSeoMetadata {
  const cleanOrigin = origin.replace(/\/+$/, '') || 'https://hopetheorylabs.vercel.app';
  const cleanPath = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const parsed = parseRoute(cleanPath);

  if (parsed.route === '/404') {
    return {
      status: 404,
      route: '/404',
      title: ROUTE_TITLES['/404'],
      description: ROUTE_DESCRIPTIONS['/404'],
      canonicalPath: cleanPath,
      canonicalUrl: `${cleanOrigin}${cleanPath}`,
      ogImage: `${cleanOrigin}/og.png`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: ROUTE_TITLES['/404'],
        url: `${cleanOrigin}${cleanPath}`,
      },
    };
  }

  let title = ROUTE_TITLES[parsed.route];
  let description = ROUTE_DESCRIPTIONS[parsed.route];
  let canonicalPath: string = parsed.route;

  if (parsed.route === '/work' && parsed.workSlug) {
    const workCase = en.work.cases.find((c) => c.slug === parsed.workSlug);
    if (workCase) {
      title = `${workCase.title} · ${workCase.tag} — Hope Theory Labs`;
      description = workCase.summary;
      canonicalPath = `/work/${workCase.slug}`;
    }
  }

  const canonicalUrl = `${cleanOrigin}${canonicalPath === '/' ? '/' : canonicalPath}`;

  const baseServiceSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: 'Hope Theory Labs',
    url: canonicalUrl,
    image: `${cleanOrigin}/og.png`,
    email: en.contact.email,
    telephone: '+8801718463471',
    areaServed: 'Bangladesh',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Dhaka',
      addressCountry: 'BD',
    },
  };

  let jsonLd: Record<string, unknown> = baseServiceSchema;

  if (parsed.route === '/' || parsed.route === '/pricing') {
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        baseServiceSchema,
        {
          '@type': 'FAQPage',
          mainEntity: en.faq.items.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    };
  } else if (parsed.route === '/verba') {
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        baseServiceSchema,
        {
          '@type': 'SoftwareApplication',
          name: 'Verba by Hope Theory Labs',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web, iOS, Android (PWA)',
          url: 'https://verba-htl.vercel.app/',
          image: `${cleanOrigin}/og.png`,
          description,
          creator: {
            '@type': 'Organization',
            name: 'Hope Theory Labs',
          },
          offers: {
            '@type': 'Offer',
            name: 'Verba Hospitality Starter Pack',
            price: '10',
            priceCurrency: 'USD',
          },
        },
      ],
    };
  } else if (parsed.route === '/blog') {
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Hope Theory Labs Studio Journal',
      url: canonicalUrl,
      image: `${cleanOrigin}/og.png`,
      description,
      publisher: {
        '@type': 'Organization',
        name: 'Hope Theory Labs',
      },
    };
  }

  return {
    status: 200,
    route: parsed.route,
    title,
    description,
    canonicalPath,
    canonicalUrl,
    ogImage: `${cleanOrigin}/og.png`,
    jsonLd,
  };
}

export function injectRouteSeo(html: string, seo: RouteSeoMetadata): string {
  const safeTitle = escapeHtmlAttr(seo.title);
  const safeDesc = escapeHtmlAttr(seo.description);
  const safeUrl = escapeHtmlAttr(seo.canonicalUrl);
  const safeImage = escapeHtmlAttr(seo.ogImage);
  const safeJsonLd = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');

  const fallback = `<noscript id="static-summary"><main>
    <h1>${safeTitle}</h1><p>${safeDesc}</p>
    <nav><a href="/">Home</a> · <a href="/services">Services</a> ·
      <a href="/work">Work</a> · <a href="/pricing">Pricing</a> · <a href="/contact">Contact</a></nav>
    <p><a href="${escapeHtmlAttr(en.hero.whatsappLink)}">Request a 15-minute conversation on WhatsApp</a>
    · <a href="mailto:${escapeHtmlAttr(en.contact.email)}">${escapeHtmlAttr(en.contact.email)}</a></p>
    <p lang="bn">১৫ মিনিট কথা বলতে WhatsApp বা ইমেইলে যোগাযোগ করুন।</p>
  </main></noscript>`;
  let out = html.replace(/<noscript id="static-summary">[\s\S]*?<\/noscript>/i, '')
    .replace(/<body>/i, () => '<body>' + fallback);
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${safeDesc}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${safeTitle}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${safeDesc}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${safeImage}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`,
  );
  if (/<meta\s+name="twitter:image"/i.test(out)) {
    out = out.replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
      `<meta name="twitter:image" content="${safeImage}" />`,
    );
  }
  if (/<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i.test(out)) {
    out = out.replace(
      /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json">${safeJsonLd}</script>`,
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <script type="application/ld+json">${safeJsonLd}</script>\n  </head>`,
    );
  }

  if (/<link\s+rel="canonical"/i.test(out)) {
    out = out.replace(/<link\s+rel="canonical"[\s\S]*?\/>/i, `<link rel="canonical" href="${safeUrl}" />`);
  } else {
    out = out.replace(/<\/head>/i, `    <link rel="canonical" href="${safeUrl}" />\n  </head>`);
  }

  if (/<meta\s+property="og:url"/i.test(out)) {
    out = out.replace(/<meta\s+property="og:url"[\s\S]*?\/>/i, `<meta property="og:url" content="${safeUrl}" />`);
  } else {
    out = out.replace(/<\/head>/i, `    <meta property="og:url" content="${safeUrl}" />\n  </head>`);
  }

  if (seo.route === '/studio' && !/<meta\s+name="robots"/i.test(out)) {
    out = out.replace(/<\/head>/i, `    <meta name="robots" content="noindex, nofollow" />\n  </head>`);
  } else if (seo.status === 404 && !/<meta\s+name="robots"/i.test(out)) {
    out = out.replace(/<\/head>/i, `    <meta name="robots" content="noindex, follow" />\n  </head>`);
  }

  return out;
}

/** Stable non-cryptographic FNV-1a fingerprint of a client IP for privacy-preserving rate limiting. */
export function fingerprintIp(rawIp: string): string {
  const input = `hope-theory-labs:${rawIp.trim() || 'unknown'}`;
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export interface RateLimiter {
  check: (key: string, now?: number) => { allowed: boolean; remaining: number; retryAfterSec: number };
  reset: () => void;
  size: () => number;
}

/**
 * Sliding-window in-memory rate limiter with bounded memory.
 *
 * Deployment caveat: state is stored in process memory (`Map`). On a single
 * long-lived Node process this enforces exact per-IP limits; on multi-instance
 * deployments or serverless functions (e.g. Vercel Functions, multi-replica
 * Cloud Run), each warm instance maintains its own independent window and cold
 * starts reset counts. Pair with edge/WAF or Redis (e.g. Upstash) rate limiting
 * if strict cross-instance enforcement is needed.
 */
export function createRateLimiter(
  limit: number,
  windowMs: number,
  maxEntries = 5000,
): RateLimiter {
  const buckets = new Map<string, number[]>();
  const entryCap = Math.max(1, Math.floor(maxEntries));

  return {
    check(key: string, now = Date.now()) {
      const existing = (buckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
      if (existing.length >= limit) {
        const oldest = existing[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
        // Refresh insertion order so active rate-limited keys are not evicted prematurely
        buckets.delete(key);
        buckets.set(key, existing);
        return { allowed: false, remaining: 0, retryAfterSec };
      }

      existing.push(now);
      buckets.delete(key);
      buckets.set(key, existing);

      if (buckets.size > entryCap) {
        for (const [k, times] of buckets) {
          const last = times[times.length - 1];
          if (!last || now - last >= windowMs) buckets.delete(k);
        }
        // If active keys still exceed the cap (e.g. distributed flood), evict oldest entries
        while (buckets.size > entryCap) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey === undefined) break;
          buckets.delete(oldestKey);
        }
      }

      return {
        allowed: true,
        remaining: Math.max(0, limit - existing.length),
        retryAfterSec: 0,
      };
    },
    reset() {
      buckets.clear();
    },
    size() {
      return buckets.size;
    },
  };
}

/**
 * Parses Express `trust proxy` hop count from env (`TRUST_PROXY`), defaulting to `1`
 * for standard single-proxy hosting (Cloud Run, Vercel, Nginx, Render).
 */
export function parseTrustProxySetting(raw?: string): number | boolean {
  const trimmed = raw?.trim().toLowerCase();
  if (!trimmed) return 1;
  if (trimmed === 'false' || trimmed === '0') return false;
  const parsed = Number.parseInt(trimmed, 10);
  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 10) return parsed;
  return 1;
}

/**
 * Resolves the client IP using Express's `req.ip` (which respects `trust proxy`
 * hop count from the right-hand side instead of the client-spoofable leftmost
 * X-Forwarded-For entry). Falls back to socket remoteAddress.
 */
export function extractTrustedClientIp(req: {
  ip?: string | null;
  socket?: { remoteAddress?: string | null } | null;
}): string {
  const fromExpress = typeof req.ip === 'string' ? req.ip.trim() : '';
  if (fromExpress) return fromExpress;
  const fromSocket = typeof req.socket?.remoteAddress === 'string' ? req.socket.remoteAddress.trim() : '';
  return fromSocket || 'unknown';
}

export interface SecurityHeaderOptions {
  allowIframeEmbed?: boolean;
  selfHostedFonts?: boolean;
}

export function buildSecurityHeaders(
  isProduction: boolean,
  options: SecurityHeaderOptions = {},
): Record<string, string> {
  const allowIframeEmbed = Boolean(options.allowIframeEmbed);
  const selfHostedFonts = options.selfHostedFonts ?? true;

  const scriptSrc = isProduction
    ? "script-src 'self' https://apis.google.com https://www.gstatic.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com";

  const styleSrc = selfHostedFonts
    ? "style-src 'self' 'unsafe-inline'"
    : "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com";

  const fontSrc = selfHostedFonts
    ? "font-src 'self' data:"
    : "font-src 'self' data: https://fonts.gstatic.com";

  const cspDirectives = [
    "default-src 'self'",
    scriptSrc,
    styleSrc,
    fontSrc,
    "img-src 'self' data: blob: https://*.googleusercontent.com https://*.gstatic.com",
    `connect-src 'self'${isProduction ? '' : ' ws://localhost:*'} https://*.googleapis.com https://*.firebaseio.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com wss://*.firebaseio.com`,
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://docs.google.com https://drive.google.com",
    "base-uri 'self'",
    "form-action 'self' https://wa.me",
    "object-src 'none'",
  ];

  const enforceFrameDeny = isProduction && !allowIframeEmbed;
  if (enforceFrameDeny) {
    cspDirectives.push("frame-ancestors 'none'");
  }

  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
    'Content-Security-Policy': cspDirectives.join('; '),
  };

  if (enforceFrameDeny) {
    headers['X-Frame-Options'] = 'DENY';
  }

  if (isProduction) {
    headers['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains; preload';
  }

  return headers;
}
