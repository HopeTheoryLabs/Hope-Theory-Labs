import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContactWhatsAppHref,
  buildPhoneWhatsAppMessage,
  calculatePackageBreakdown,
  countPhoneItems,
  formatBdt,
  getPageTitle,
  incrementPhoneItem,
  isSafeExternalUrl,
  normalizeRoute,
  parseRoute,
  validateContactBrief,
} from './siteLogic';
import {
  countMarkdownWords,
  estimateReadMinutes,
  filterBlogPosts,
  formatReadTimeLabel,
  getAvailableCategories,
  getFeaturedOrLatestPosts,
  getPostCategory,
  INITIAL_BLOG_POSTS,
  parseMarkdownBlocks,
  validateBlogPostInput,
  validateNewsletterEmail,
} from './blogLogic';
import { isIdentityQuestion, matchFaq, unknownPrice } from '../lib/assistant/kb';
import {
  clampZoom,
  getNextZoom,
  LIGHTBOX_MAX_ZOOM,
  LIGHTBOX_MIN_ZOOM,
  stepLightboxIndex,
} from './lightboxLogic';
import { filterFaqItems, toggleFaqItem } from './faqLogic';
import {
  buildSecurityHeaders,
  createRateLimiter,
  fingerprintIp,
  injectRouteSeo,
  resolveRouteSeo,
} from './serverHelpers';
import { createFrameMonitor, lowerTier } from '../components/experience/quality';
import { en } from '../content/en';
import { bn } from '../content/bn';

test('parseRoute and normalizeRoute map valid routes, /work/:slug, and /404 cleanly', () => {
  assert.equal(normalizeRoute('/'), '/');
  assert.equal(normalizeRoute('/approach/'), '/approach');
  assert.equal(normalizeRoute('/services/'), '/services');
  assert.equal(normalizeRoute('/work'), '/work');
  assert.equal(normalizeRoute('/pricing'), '/pricing');
  assert.equal(normalizeRoute('/blog'), '/blog');
  assert.equal(normalizeRoute('/contact'), '/contact');
  assert.equal(normalizeRoute('/about'), '/about');
  assert.equal(normalizeRoute('/unknown'), '/404');

  assert.deepEqual(parseRoute('/work/shonchoy'), { route: '/work', workSlug: 'shonchoy' });
  assert.deepEqual(parseRoute('/work/rollers-republic/'), { route: '/work', workSlug: 'rollers-republic' });
  assert.deepEqual(parseRoute('/work/nonexistent'), { route: '/404', workSlug: null });

  assert.match(getPageTitle('/approach'), /Approach/);
  assert.match(getPageTitle('/work'), /Selected Work/);
  assert.match(getPageTitle('/work', 'shonchoy'), /Shonchoy/);
  assert.match(getPageTitle('/404'), /Not Found/);
});

test('Rollers Republic phone cart increments, cycles cleanly, and builds WhatsApp order text', () => {
  let cart = {};
  assert.equal(
    buildPhoneWhatsAppMessage(cart, "Hi! I'd like to order: 1 × RAW Classic papers. Cash on delivery."),
    "Hi! I'd like to order: 1 × RAW Classic papers. Cash on delivery.",
  );

  cart = incrementPhoneItem(cart, 'RAW Classic papers');
  cart = incrementPhoneItem(cart, 'RAW Classic papers');
  cart = incrementPhoneItem(cart, 'Rizla filter tips');

  assert.equal(countPhoneItems(cart), 3);
  assert.equal(
    buildPhoneWhatsAppMessage(cart, ''),
    "Hi! I'd like to order: 2 × RAW Classic papers, 1 × Rizla filter tips. Cash on delivery.",
  );

  for (let i = 0; i < 4; i++) {
    cart = incrementPhoneItem(cart, 'RAW Classic papers');
  }
  assert.equal(countPhoneItems(cart), 1);
});

test('calculatePackageBreakdown enforces approved taka prices and 50/25/25 milestones', () => {
  const starter = calculatePackageBreakdown('Starter');
  assert.equal(starter.effectiveBdt, 10000);
  assert.equal(starter.deposit50Bdt, 5000);
  assert.equal(starter.approval25Bdt, 2500);
  assert.equal(starter.launch25Bdt, 2500);

  const counterFounding = calculatePackageBreakdown('Counter', { foundingOffer: true, monthlyCare: true });
  assert.equal(counterFounding.isFoundingApplied, true);
  assert.equal(counterFounding.effectiveBdt, 15000);
  assert.equal(counterFounding.deposit50Bdt, 7500);
  assert.equal(formatBdt(counterFounding.effectiveBdt), '৳15,000');

  const showroom = calculatePackageBreakdown('Showroom', { foundingOffer: true });
  assert.equal(showroom.isFoundingApplied, false);
  assert.equal(showroom.effectiveBdt, 45000);
});

test('validateContactBrief catches blank or malformed submissions and formats structured WhatsApp URLs', () => {
  const invalid = validateContactBrief(' ', 'hi', 'bad');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.contact);
  assert.ok(invalid.errors.need);

  const valid = validateContactBrief('Tariq', 'Automate invoice intake into our ERP.', 'tariq@company.bd');
  assert.equal(valid.valid, true);
  assert.equal(validateContactBrief('Tariq', 'Need a storefront quickly.', '+8801718463471').valid, true);

  const href = buildContactWhatsAppHref('Tariq', 'Automate invoice intake into our ERP.', {
    workType: 'AI integration or automation',
    timeframe: 'In 1–3 months',
    contact: 'tariq@company.bd',
  });
  assert.match(href, /wa\.me\/8801718463471/);
  assert.match(decodeURIComponent(href), /AI integration or automation/);
  assert.match(decodeURIComponent(href), /In 1–3 months/);
  assert.match(decodeURIComponent(href), /tariq@company\.bd/);
});

test('assistant KB FAQ matching, bilingual Bangla replies, identity guard, and price guard work accurately', () => {
  const priceMatch = matchFaq('Compare website packages');
  assert.equal(priceMatch.id, 'price');
  assert.match(priceMatch.reply, /৳10,000/);
  assert.match(priceMatch.reply, /৳25,000/);
  assert.match(priceMatch.reply, /৳45,000/);

  const bnPriceMatch = matchFaq('ওয়েবসাইট প্যাকেজের দাম কত?');
  assert.equal(bnPriceMatch.id, 'price');
  assert.match(bnPriceMatch.reply, /৳10,000/);
  assert.match(bnPriceMatch.reply, /[\u0980-\u09FF]/);

  assert.equal(isIdentityQuestion('Who made you?'), true);
  assert.equal(isIdentityQuestion('Are you ChatGPT or Gemini?'), true);
  assert.equal(isIdentityQuestion('তোমাকে কে বানিয়েছে?'), true);
  assert.equal(isIdentityQuestion('How much does Counter cost?'), false);

  assert.equal(unknownPrice('Counter is ৳25,000 and Founding is ৳15,000.'), null);
  assert.equal(unknownPrice('Special offer only ৳9,500!'), '৳9,500');
});

test('markdown parser, blog validation, and post filtering handle headings, lists, links, and CRUD drafts', () => {
  const blocks = parseMarkdownBlocks(
    '## Studio Title\n\n- **Bold** item with [safe link](/pricing)\n\n> Quoted line\n\n```\nconst x = 1;\n```',
  );
  assert.equal(blocks[0]?.type, 'heading');
  assert.equal(blocks[1]?.type, 'list');
  assert.equal(blocks[2]?.type, 'blockquote');
  assert.equal(blocks[3]?.type, 'code');

  const unsafeBlocks = parseMarkdownBlocks('Click [trap](javascript:alert(1))');
  assert.equal(unsafeBlocks[0]?.type, 'paragraph');
  if (unsafeBlocks[0]?.type === 'paragraph') {
    assert.equal(unsafeBlocks[0].segments[1]?.type, 'text');
  }

  const badDraft = validateBlogPostInput({
    title: 'Hi',
    author: '',
    date: 'bad',
    category: '',
    content: 'short',
  });
  assert.equal(badDraft.valid, false);
  assert.ok(badDraft.errors.title);
  assert.ok(badDraft.errors.category);
  assert.ok(badDraft.errors.content);

  assert.equal(INITIAL_BLOG_POSTS.length, 5);
  const initialCategories = new Set(INITIAL_BLOG_POSTS.map((p) => getPostCategory(p)));
  assert.equal(initialCategories.size, 5);
  assert.equal(filterBlogPosts(INITIAL_BLOG_POSTS, '', 'AI').length, 1);
  assert.equal(filterBlogPosts(INITIAL_BLOG_POSTS, '', 'Engineering').length, 1);
  assert.equal(filterBlogPosts(INITIAL_BLOG_POSTS, '', 'Company').length, 1);
  assert.equal(filterBlogPosts(INITIAL_BLOG_POSTS, '', 'Case Studies').length, 1);
  assert.equal(filterBlogPosts(INITIAL_BLOG_POSTS, '', 'Websites').length, 1);
  assert.ok(getAvailableCategories(INITIAL_BLOG_POSTS).includes('Case Studies'));
  assert.equal(getFeaturedOrLatestPosts(INITIAL_BLOG_POSTS, 5).length, 5);

  const longDraft = Array.from({ length: 250 }, () => 'software').join(' ');
  assert.equal(countMarkdownWords(longDraft), 250);
  assert.equal(estimateReadMinutes(longDraft), 2);
  assert.equal(formatReadTimeLabel(longDraft), '2 min read');
  assert.equal(formatReadTimeLabel('Brief note.'), '1 min read');

  assert.equal(validateNewsletterEmail('').valid, false);
  assert.equal(validateNewsletterEmail('not-an-email').valid, false);
  const validSub = validateNewsletterEmail('  Founder@HopeTheory.DEV ');
  assert.equal(validSub.valid, true);
  assert.equal(validSub.email, 'founder@hopetheory.dev');
});

test('lightbox zoom clamping and circular gallery stepping behave deterministically', () => {
  assert.equal(clampZoom(0.2), LIGHTBOX_MIN_ZOOM);
  assert.equal(clampZoom(5), LIGHTBOX_MAX_ZOOM);
  assert.equal(clampZoom(Number.NaN), LIGHTBOX_MIN_ZOOM);

  assert.equal(getNextZoom(1, 'in'), 1.25);
  assert.equal(getNextZoom(1, 'out'), 1);
  assert.equal(getNextZoom(2, 'reset'), 1);

  assert.equal(stepLightboxIndex(0, -1, 6), 5);
  assert.equal(stepLightboxIndex(5, 1, 6), 0);
  assert.equal(stepLightboxIndex(2, 1, 6), 3);
  assert.equal(stepLightboxIndex(0, 1, 0), 0);
});

test('FAQ filtering and accordion toggle handle pricing, timelines, and deliverables cleanly', () => {
  assert.equal(filterFaqItems(en.faq.items, 'all').length, 9);
  assert.equal(filterFaqItems(en.faq.items, 'pricing').length, 3);
  assert.equal(filterFaqItems(en.faq.items, 'timelines').length, 3);
  assert.equal(filterFaqItems(en.faq.items, 'deliverables').length, 3);

  assert.equal(toggleFaqItem(null, 'custom-pricing'), 'custom-pricing');
  assert.equal(toggleFaqItem('custom-pricing', 'custom-pricing'), null);
  assert.equal(toggleFaqItem('custom-pricing', 'audit-timeline'), 'audit-timeline');
});

test('serverHelpers SEO resolution, HTML injection, rate limiter, IP fingerprint, and security headers', () => {
  const homeSeo = resolveRouteSeo('/', 'https://hopetheorylabs.vercel.app');
  assert.equal(homeSeo.status, 200);
  assert.equal(homeSeo.canonicalUrl, 'https://hopetheorylabs.vercel.app/');

  const workSeo = resolveRouteSeo('/work/shonchoy', 'https://hopetheorylabs.vercel.app');
  assert.equal(workSeo.status, 200);
  assert.match(workSeo.title, /Shonchoy/);

  const missingSeo = resolveRouteSeo('/does-not-exist', 'https://hopetheorylabs.vercel.app');
  assert.equal(missingSeo.status, 404);
  assert.equal(missingSeo.route, '/404');

  const sampleHtml = `<!doctype html><html><head><title>Old</title><meta name="description" content="Old" /><meta property="og:title" content="Old" /><meta property="og:description" content="Old" /></head><body></body></html>`;
  const injected = injectRouteSeo(sampleHtml, missingSeo);
  assert.match(injected, /<title>Page Not Found — Hope Theory Labs<\/title>/);
  assert.match(injected, /noindex, follow/);
  assert.match(injected, /application\/ld\+json/);

  const fp1 = fingerprintIp('203.0.113.10');
  const fp2 = fingerprintIp('203.0.113.10');
  const fp3 = fingerprintIp('203.0.113.11');
  assert.equal(fp1, fp2);
  assert.notEqual(fp1, fp3);
  assert.equal(fp1.length, 8);

  const limiter = createRateLimiter(2, 60_000);
  assert.equal(limiter.check('k1', 1000).allowed, true);
  assert.equal(limiter.check('k1', 2000).allowed, true);
  assert.equal(limiter.check('k1', 3000).allowed, false);
  assert.equal(limiter.check('k1', 62_000).allowed, true);

  const headers = buildSecurityHeaders(true);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.match(headers['Strict-Transport-Security'] || '', /max-age=/);
});

test('Bangla translations are enabled, complete, and preserve structural parity with English', () => {
  assert.equal(en.header.banglaEnabled, true);
  assert.equal(bn.header.banglaEnabled, true);
  assert.equal(bn.header.nav.length, en.header.nav.length);
  assert.equal(bn.services.pillars.length, en.services.pillars.length);
  assert.equal(bn.pricing.tiers.length, en.pricing.tiers.length);
  assert.equal(bn.pricing.aiCards.length, en.pricing.aiCards.length);
  assert.equal(bn.work.cases.length, en.work.cases.length);
  assert.equal(bn.faq.items.length, en.faq.items.length);
  assert.match(bn.hero.heading, /[\u0980-\u09FF]/);
  assert.match(bn.services.heading, /[\u0980-\u09FF]/);
  assert.match(bn.faq.heading, /[\u0980-\u09FF]/);
  assert.match(bn.assistant.intro, /[\u0980-\u09FF]/);
});

test('WebGL frame monitor detects sustained slow frames, ignores tab-hidden spikes, and downgrades cleanly', () => {
  assert.equal(lowerTier('high'), 'mid');
  assert.equal(lowerTier('mid'), 'low');
  assert.equal(lowerTier('low'), 'low');

  let downgradeCalls = 0;
  const monitor = createFrameMonitor(
    () => {
      downgradeCalls += 1;
    },
    { windowSize: 10, thresholdMs: 40, maxSampleMs: 250, cooldownFrames: 10 },
  );

  // Fast frames never downgrade
  for (let i = 0; i < 15; i++) {
    assert.equal(monitor.sample(16.6), false);
  }
  assert.equal(downgradeCalls, 0);

  // Huge tab-switch spike is ignored
  assert.equal(monitor.sample(1200), false);
  assert.equal(downgradeCalls, 0);

  // Sustained slow frames trigger downgrade once, then respect cooldown
  for (let i = 0; i < 10; i++) {
    monitor.sample(55);
  }
  assert.equal(downgradeCalls, 1);
  assert.equal(monitor.getDowngradeCount(), 1);

  for (let i = 0; i < 8; i++) {
    assert.equal(monitor.sample(60), false);
  }
  assert.equal(downgradeCalls, 1);
});

test('malformed URI routes, external URL safety, bilingual form validation, and prod CSP hardening', () => {
  // Malformed percent-encoding in /work/:slug returns /404 safely instead of throwing URIError
  assert.deepEqual(parseRoute('/work/%E0%A4%A'), { route: '/404', workSlug: null });

  // External URL validation blocks unsafe schemes
  assert.equal(isSafeExternalUrl('https://cal.com/hopetheorylabs/intro'), true);
  assert.equal(isSafeExternalUrl('http://localhost:3000'), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeExternalUrl('not-a-url'), false);

  // Bilingual Bangla contact validation returns Bangla guidance
  const bnErrors = validateContactBrief('', 'hi', 'bad', 'bn');
  assert.equal(bnErrors.valid, false);
  assert.match(bnErrors.errors.name ?? '', /[\u0980-\u09FF]/);
  assert.match(bnErrors.errors.contact ?? '', /[\u0980-\u09FF]/);
  assert.match(bnErrors.errors.need ?? '', /[\u0980-\u09FF]/);

  // Production CSP omits unsafe-eval while development retains it
  const prodCsp = buildSecurityHeaders(true)['Content-Security-Policy'];
  const devCsp = buildSecurityHeaders(false)['Content-Security-Policy'];
  assert.equal(prodCsp.includes("'unsafe-eval'"), false);
  assert.equal(devCsp.includes("'unsafe-eval'"), true);
});

