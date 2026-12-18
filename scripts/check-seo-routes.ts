import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseRoute, SITEMAP_ROUTES, SITE_ORIGIN } from '../src/utils/siteLogic';
import { resolveRouteSeo } from '../src/utils/serverHelpers';

const root = process.cwd();
const sitemapXml = readFileSync(resolve(root, 'public/sitemap.xml'), 'utf8');
const robotsTxt = readFileSync(resolve(root, 'public/robots.txt'), 'utf8');
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');

const errors: string[] = [];

// 1. Parse sitemap.xml <loc> URLs and verify origin + exact match with SITEMAP_ROUTES
const locMatches = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const sitemapPaths: string[] = [];

for (const loc of locMatches) {
  let url: URL;
  try {
    url = new URL(loc);
  } catch {
    errors.push(`Invalid <loc> URL in public/sitemap.xml: ${loc}`);
    continue;
  }
  if (url.origin !== SITE_ORIGIN) {
    errors.push(`Sitemap <loc> origin mismatch: expected ${SITE_ORIGIN}, got ${url.origin} (${loc})`);
  }
  const routePath = url.pathname.replace(/\/+$/, '') || '/';
  sitemapPaths.push(routePath);
  if (parseRoute(routePath).route === '/404') {
    errors.push(`Sitemap route "${routePath}" does not match any valid route in parseRoute()`);
  }
}

const expectedSet = new Set(SITEMAP_ROUTES);
const actualSet = new Set(sitemapPaths);

if (sitemapPaths.length !== actualSet.size) {
  errors.push('public/sitemap.xml contains duplicate route entries.');
}
for (const route of expectedSet) {
  if (!actualSet.has(route)) {
    errors.push(`Route "${route}" exists in SITEMAP_ROUTES but is missing from public/sitemap.xml`);
  }
}
for (const route of actualSet) {
  if (!expectedSet.has(route)) {
    errors.push(`Route "${route}" exists in public/sitemap.xml but is missing from SITEMAP_ROUTES`);
  }
}

// 2. Verify robots.txt references the exact canonical sitemap URL and allows /
const expectedSitemapLine = `Sitemap: ${SITE_ORIGIN}/sitemap.xml`;
if (!robotsTxt.includes(expectedSitemapLine)) {
  errors.push(`public/robots.txt is missing "${expectedSitemapLine}"`);
}
if (!/^Allow:\s*\/\s*$/m.test(robotsTxt)) {
  errors.push('public/robots.txt must include "Allow: /"');
}

// 3. Verify index.html og:image and JSON-LD image are absolute HTTPS URLs
const ogImageMatch = indexHtml.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
if (!ogImageMatch || !/^https:\/\//.test(ogImageMatch[1])) {
  errors.push(`index.html og:image must be an absolute https:// URL (got ${ogImageMatch?.[1] ?? 'missing'})`);
}
const jsonLdMatch = indexHtml.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
if (!jsonLdMatch) {
  errors.push('index.html is missing a JSON-LD script block');
} else {
  const parsed = JSON.parse(jsonLdMatch[1]) as { image?: unknown };
  if (typeof parsed.image !== 'string' || !/^https:\/\//.test(parsed.image)) {
    errors.push(`index.html JSON-LD image must be an absolute https:// URL (got ${String(parsed.image)})`);
  }
}

// 4. Verify resolveRouteSeo returns absolute ogImage and JSON-LD image for every sitemap route
for (const route of SITEMAP_ROUTES) {
  const seo = resolveRouteSeo(route, SITE_ORIGIN);
  if (!/^https:\/\//.test(seo.ogImage)) {
    errors.push(`resolveRouteSeo("${route}").ogImage is not absolute: ${seo.ogImage}`);
  }
  const graph = Array.isArray(seo.jsonLd['@graph'])
    ? (seo.jsonLd['@graph'] as Array<Record<string, unknown>>)
    : [seo.jsonLd];
  const hasAbsoluteImage = graph.some(
    (node) => typeof node.image === 'string' && /^https:\/\//.test(node.image),
  );
  if (!hasAbsoluteImage) {
    errors.push(`resolveRouteSeo("${route}").jsonLd is missing an absolute https:// image URL`);
  }
}

if (errors.length > 0) {
  console.error('[check-seo-routes] FAILED:');
  for (const err of errors) console.error(` - ${err}`);
  process.exit(1);
}

console.log(
  `[check-seo-routes] OK — ${SITEMAP_ROUTES.length} routes aligned across sitemap.xml, robots.txt, and siteLogic.ts with absolute OG/JSON-LD images.`,
);
