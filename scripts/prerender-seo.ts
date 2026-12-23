import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { injectRouteSeo, resolveRouteSeo } from '../src/utils/serverHelpers';
import { SITE_ORIGIN } from '../src/utils/siteLogic';

const ROOT = process.cwd();
const DIST_DIR = resolve(ROOT, 'dist');
const DIST_INDEX = resolve(DIST_DIR, 'index.html');
const SITEMAP_PATH = resolve(ROOT, 'public/sitemap.xml');

function extractSitemapLocations(xml: string): string[] {
  const matches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)];
  return matches.map((m) => m[1].trim()).filter(Boolean);
}

function main(): void {
  const templateHtml = readFileSync(DIST_INDEX, 'utf8');
  const sitemapXml = readFileSync(SITEMAP_PATH, 'utf8');
  const locations = extractSitemapLocations(sitemapXml);

  if (locations.length === 0) {
    throw new Error('[prerender-seo] public/sitemap.xml contains no <loc> entries.');
  }

  let written = 0;

  for (const loc of locations) {
    const parsedUrl = new URL(loc);
    const origin = parsedUrl.origin || SITE_ORIGIN;
    const routePath = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    const seo = resolveRouteSeo(routePath, origin);

    if (seo.status !== 200) {
      throw new Error(`[prerender-seo] Sitemap route "${routePath}" resolved to HTTP ${seo.status}.`);
    }

    const html = injectRouteSeo(templateHtml, seo);
    const targetFile =
      routePath === '/'
        ? DIST_INDEX
        : resolve(DIST_DIR, routePath.replace(/^\/+/, ''), 'index.html');

    mkdirSync(dirname(targetFile), { recursive: true });
    writeFileSync(targetFile, html, 'utf8');
    written += 1;
  }

  // Emit dist/studio/index.html with noindex metadata so /studio stays excluded from search engines
  const studioSeo = resolveRouteSeo('/studio', SITE_ORIGIN);
  const studioHtml = injectRouteSeo(templateHtml, studioSeo);
  const studioFile = resolve(DIST_DIR, 'studio', 'index.html');
  mkdirSync(dirname(studioFile), { recursive: true });
  writeFileSync(studioFile, studioHtml, 'utf8');

  // Also emit dist/404.html with noindex metadata for static hosts (e.g. Vercel)
  const notFoundSeo = resolveRouteSeo('/404', SITE_ORIGIN);
  const notFoundHtml = injectRouteSeo(templateHtml, notFoundSeo);
  writeFileSync(resolve(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  console.log(
    `[prerender-seo] Wrote ${written} static route HTML files from sitemap.xml plus dist/studio/index.html and dist/404.html.`,
  );
}

main();
