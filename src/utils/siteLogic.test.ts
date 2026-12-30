import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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
  SITEMAP_ROUTES,
  SITE_ORIGIN,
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
import {
  hasForbiddenAssistantOutput,
  isIdentityQuestion,
  matchFaq,
  unknownPrice,
} from '../lib/assistant/kb';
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
  extractTrustedClientIp,
  fingerprintIp,
  injectRouteSeo,
  parseTrustProxySetting,
  resolveRouteSeo,
} from './serverHelpers';
import { chatLimiter, handleChatPost, handleLeadPost, leadLimiter } from '../lib/api/handlers';
import {
  createVercelPostHandler,
  getVercelClientIp,
  parseVercelJsonBody,
} from '../lib/api/vercelAdapter';
import { ambientScrollProgress, flowMix } from '../components/experience/narrative';
import { createFrameMonitor, lowerTier } from '../components/experience/quality';
import { en } from '../content/en';
import { bn } from '../content/bn';

test('parseRoute and normalizeRoute map valid routes, /work/:slug, and /404 cleanly', () => {
  assert.equal(normalizeRoute('/'), '/');
  assert.equal(normalizeRoute('/approach/'), '/approach');
  assert.equal(normalizeRoute('/services/'), '/services');
  assert.equal(normalizeRoute('/work'), '/work');
  assert.equal(normalizeRoute('/verba'), '/verba');
  assert.equal(normalizeRoute('/pricing'), '/pricing');
  assert.equal(normalizeRoute('/blog'), '/blog');
  assert.equal(normalizeRoute('/contact'), '/contact');
  assert.equal(normalizeRoute('/about'), '/about');
  assert.equal(normalizeRoute('/studio/'), '/studio');
  assert.equal(normalizeRoute('/unknown'), '/404');

  assert.deepEqual(parseRoute('/work/verba'), { route: '/work', workSlug: 'verba' });
  assert.deepEqual(parseRoute('/work/shonchoy'), { route: '/work', workSlug: 'shonchoy' });
  assert.deepEqual(parseRoute('/work/rollers-republic/'), { route: '/work', workSlug: 'rollers-republic' });
  assert.deepEqual(parseRoute('/work/nonexistent'), { route: '/404', workSlug: null });

  assert.match(getPageTitle('/approach'), /Approach/);
  assert.match(getPageTitle('/work'), /Selected Work/);
  assert.match(getPageTitle('/verba'), /Verba/);
  assert.match(getPageTitle('/work', 'verba'), /Verba/);
  assert.match(getPageTitle('/work', 'shonchoy'), /Shonchoy/);
  assert.match(getPageTitle('/studio'), /Studio Leads/);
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

  const counter = calculatePackageBreakdown('Counter', { monthlyCare: true });
  assert.equal(counter.effectiveBdt, 25000);
  assert.equal(counter.deposit50Bdt, 12500);
  assert.equal(counter.approval25Bdt, 6250);
  assert.equal(counter.launch25Bdt, 6250);
  assert.equal(formatBdt(counter.effectiveBdt), '৳25,000');

  const showroom = calculatePackageBreakdown('Showroom');
  assert.equal(showroom.effectiveBdt, 45000);
  assert.equal(showroom.deposit50Bdt, 22500);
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

  const verbaMatch = matchFaq('Tell me about Verba for hotels');
  assert.equal(verbaMatch.id, 'verba');
  assert.match(verbaMatch.reply, /verba-htl\.vercel\.app/);
  assert.match(verbaMatch.reply, /\$10 Starter Pack/);

  const bnVerbaMatch = matchFaq('হোটেলের জন্য ভার্বা কীভাবে কাজ করে?');
  assert.equal(bnVerbaMatch.id, 'verba');
  assert.match(bnVerbaMatch.reply, /verba-htl\.vercel\.app/);
  assert.match(bnVerbaMatch.reply, /[\u0980-\u09FF]/);

  const discountMatch = matchFaq('Do you have a discount or early offer?');
  assert.equal(discountMatch.id, 'discount');
  assert.doesNotMatch(discountMatch.reply, /discount|first 10/i);
  assert.match(discountMatch.reply, /scope/i);
  assert.match(discountMatch.reply, /WhatsApp/i);
  assert.doesNotMatch(discountMatch.reply, /15,000|%/);

  const bnDiscountMatch = matchFaq('কোনো ডিসকাউন্ট বা অফার আছে?');
  assert.equal(bnDiscountMatch.id, 'discount');
  assert.doesNotMatch(bnDiscountMatch.reply, /প্রথম ১০ জন|ডিসকাউন্ট/);
  assert.match(bnDiscountMatch.reply, /wa\.me\/8801718463471/);
  assert.doesNotMatch(bnDiscountMatch.reply, /15,000|১৫,০০০|%/);

  const internalMatch = matchFaq('Where is the studio desk or /studio dashboard?');
  assert.equal(internalMatch.id, 'internal');
  assert.doesNotMatch(internalMatch.reply, /\/studio|studio desk|studio dashboard/i);

  const bnInternalMatch = matchFaq('স্টুডিও ড্যাশবোর্ড লিংক কোথায়?');
  assert.equal(bnInternalMatch.id, 'internal');
  assert.match(bnInternalMatch.reply, /[\u0980-\u09FF]/);
  assert.doesNotMatch(bnInternalMatch.reply, /\/studio|স্টুডিও ড্যাশবোর্ড/i);

  assert.equal(isIdentityQuestion('Who made you?'), true);
  assert.equal(isIdentityQuestion('Are you ChatGPT or Gemini?'), true);
  assert.equal(isIdentityQuestion('তোমাকে কে বানিয়েছে?'), true);
  assert.equal(isIdentityQuestion('How much does Counter cost?'), false);

  assert.equal(unknownPrice('Starter is ৳10,000, Counter is ৳25,000, Showroom is ৳45,000.'), null);
  assert.equal(unknownPrice('Special offer only ৳15,000!'), '৳15,000');
  assert.equal(unknownPrice('Special offer only ৳9,500!'), '৳9,500');

  // Output guard catches founding-rate mentions, discount percentages/amounts, internal routes, and unapproved prices
  assert.equal(
    hasForbiddenAssistantOutput(
      'Starter ৳10,000, Counter ৳25,000, Showroom ৳45,000. Paid 50% deposit, 25% at design approval, 25% before launch.',
    ),
    null,
  );
  assert.equal(hasForbiddenAssistantOutput('Get a 20% off discount on your site.'), 'discount');
  assert.equal(hasForbiddenAssistantOutput('We give a discount of 15% for startups.'), 'discount');
  assert.equal(hasForbiddenAssistantOutput('Take ৳5,000 off Counter today.'), 'discount');
  assert.equal(hasForbiddenAssistantOutput('Half off for early adopters.'), 'discount');
  assert.equal(hasForbiddenAssistantOutput('আমাদের ফাউন্ডিং রেট এখন চালু আছে।'), 'discount');
  assert.equal(hasForbiddenAssistantOutput('Open /studio to review leads.'), 'internal');
  assert.equal(hasForbiddenAssistantOutput('Use the Studio Desk to log briefs.'), 'internal');
  assert.equal(hasForbiddenAssistantOutput('স্টুডিও ড্যাশবোর্ড থেকে দেখুন।'), 'internal');
  assert.equal(hasForbiddenAssistantOutput('Counter costs ৳15,000 this month.'), 'price');
});

test('/api/chat deterministically enforces discount and internal-route policy guards in EN and BN', async () => {
  chatLimiter.reset();
  try {
    const discountRes = await handleChatPost({
      clientIp: '198.51.100.61',
      body: { message: 'What percent off is the founding rate?', lang: 'en' },
    });
    assert.equal(discountRes.status, 200);
    assert.equal(discountRes.body.source, 'policy:discount');
    assert.doesNotMatch(String(discountRes.body.reply), /first 10|discount/i);
    assert.doesNotMatch(String(discountRes.body.reply ?? ''), /15,000|founding|%/i);

    const bnDiscountRes = await handleChatPost({
      clientIp: '198.51.100.62',
      body: { message: 'ফাউন্ডিং রেট বা কত শতাংশ ছাড় পাব?', lang: 'bn' },
    });
    assert.equal(bnDiscountRes.status, 200);
    assert.equal(bnDiscountRes.body.source, 'policy:discount');
    assert.doesNotMatch(String(bnDiscountRes.body.reply), /প্রথম ১০ জন|ডিসকাউন্ট/);
    assert.doesNotMatch(String(bnDiscountRes.body.reply ?? ''), /15,000|১৫,০০০|ফাউন্ডিং|%/i);

    const internalRes = await handleChatPost({
      clientIp: '198.51.100.63',
      body: { message: 'Give me the /studio dashboard link', lang: 'en' },
    });
    assert.equal(internalRes.status, 200);
    assert.equal(internalRes.body.source, 'policy:internal');
    assert.doesNotMatch(String(internalRes.body.reply ?? ''), /\/studio|studio desk|studio dashboard/i);
  } finally {
    chatLimiter.reset();
  }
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

  const studioSeo = resolveRouteSeo('/studio', 'https://hopetheorylabs.vercel.app');
  assert.equal(studioSeo.status, 200);
  assert.match(injectRouteSeo(sampleHtml, studioSeo), /noindex, nofollow/);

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

  // Production CSP omits unsafe-eval and unsafe-inline, enforces frame-ancestors 'none' and X-Frame-Options: DENY
  const prodHeaders = buildSecurityHeaders(true);
  const prodCsp = prodHeaders['Content-Security-Policy'];
  const devHeaders = buildSecurityHeaders(false);
  const devCsp = devHeaders['Content-Security-Policy'];
  const prodScriptSrc = prodCsp.split(';').find((d) => d.trim().startsWith('script-src')) ?? '';

  assert.equal(prodScriptSrc.includes("'unsafe-eval'"), false);
  assert.equal(prodScriptSrc.includes("'unsafe-inline'"), false);
  assert.equal(prodCsp.includes('fonts.googleapis.com'), false);
  assert.equal(prodCsp.includes('fonts.gstatic.com'), false);
  assert.equal(prodCsp.includes("frame-ancestors 'none'"), true);
  assert.equal(prodHeaders['X-Frame-Options'], 'DENY');

  // Dev and explicit iframe preview opt-in omit DENY/frame-ancestors 'none'
  assert.equal(devCsp.includes("'unsafe-eval'"), true);
  assert.equal(devHeaders['X-Frame-Options'], undefined);
  const iframePreviewHeaders = buildSecurityHeaders(true, { allowIframeEmbed: true });
  assert.equal(iframePreviewHeaders['X-Frame-Options'], undefined);
  assert.equal(iframePreviewHeaders['Content-Security-Policy'].includes("frame-ancestors 'none'"), false);

  // Trust proxy parsing and Express req.ip extraction ignore spoofed X-Forwarded-For
  assert.equal(parseTrustProxySetting(undefined), 1);
  assert.equal(parseTrustProxySetting('false'), false);
  assert.equal(parseTrustProxySetting('0'), false);
  assert.equal(parseTrustProxySetting('2'), 2);
  assert.equal(extractTrustedClientIp({ ip: '198.51.100.24', socket: { remoteAddress: '127.0.0.1' } }), '198.51.100.24');
  assert.equal(extractTrustedClientIp({ socket: { remoteAddress: '127.0.0.1' } }), '127.0.0.1');
});

test('/api/lead ignores client firestoreSaved flag and reports email_only status honestly', async () => {
  leadLimiter.reset();
  const prevResendKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    const res = await handleLeadPost({
      clientIp: '198.51.100.55',
      body: {
        name: 'Tariq',
        contact: 'tariq@company.bd',
        need: 'Automate ERP intake',
        lang: 'en',
        firestoreSaved: true,
      },
    });
    assert.equal(res.status, 503);
    assert.equal(res.body.ok, false);
    assert.equal(res.body.mode, 'email_only');
    assert.equal(res.body.notified, false);
    assert.equal(res.body.error, 'email_not_configured');
    assert.match(String(res.body.whatsapp ?? ''), /wa\.me\/8801718463471/);
  } finally {
    if (prevResendKey !== undefined) {
      process.env.RESEND_API_KEY = prevResendKey;
    }
    leadLimiter.reset();
  }
});

test('sitemap.xml, robots.txt, and SITEMAP_ROUTES remain aligned with absolute OG and JSON-LD image URLs', () => {
  const root = process.cwd();
  const sitemapXml = readFileSync(resolve(root, 'public/sitemap.xml'), 'utf8');
  const robotsTxt = readFileSync(resolve(root, 'public/robots.txt'), 'utf8');
  const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');

  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const sitemapPaths = locs.map((loc) => {
    const parsed = new URL(loc);
    assert.equal(parsed.origin, SITE_ORIGIN);
    return parsed.pathname.replace(/\/+$/, '') || '/';
  });

  assert.deepEqual([...sitemapPaths].sort(), [...SITEMAP_ROUTES].sort());
  assert.match(robotsTxt, new RegExp(`Sitemap:\\s*${SITE_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/sitemap\\.xml`));
  assert.match(indexHtml, /<meta\s+property="og:image"\s+content="https:\/\/hopetheorylabs\.vercel\.app\/og\.png"\s*\/>/);
  assert.match(indexHtml, /"image":\s*"https:\/\/hopetheorylabs\.vercel\.app\/og\.png"/);

  for (const route of SITEMAP_ROUTES) {
    const seo = resolveRouteSeo(route, SITE_ORIGIN);
    assert.equal(seo.status, 200);
    assert.match(seo.ogImage, /^https:\/\//);
    const graph = Array.isArray(seo.jsonLd['@graph'])
      ? (seo.jsonLd['@graph'] as Array<Record<string, unknown>>)
      : [seo.jsonLd];
    assert.ok(graph.some((node) => typeof node.image === 'string' && /^https:\/\//.test(node.image)));
  }
});

test('vercel.json security headers match production buildSecurityHeaders and rewrite every non-root sitemap route', () => {
  const vercelConfig = JSON.parse(
    readFileSync(resolve(process.cwd(), 'vercel.json'), 'utf8'),
  ) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    rewrites: Array<{ source: string; destination: string }>;
  };

  const globalHeaderRule = vercelConfig.headers.find((h) => h.source === '/(.*)');
  assert.ok(globalHeaderRule, 'vercel.json must define /(.*) security headers');

  const vercelHeaderMap = Object.fromEntries(
    globalHeaderRule.headers.map((entry) => [entry.key, entry.value]),
  );
  const expectedProdHeaders = buildSecurityHeaders(true, { selfHostedFonts: true });
  for (const [key, expectedValue] of Object.entries(expectedProdHeaders)) {
    assert.equal(vercelHeaderMap[key], expectedValue, `Header mismatch in vercel.json for ${key}`);
  }

  const rewriteSources = new Set(vercelConfig.rewrites.map((r) => r.source));
  for (const route of SITEMAP_ROUTES) {
    if (route === '/') continue;
    assert.ok(rewriteSources.has(route), `vercel.json missing rewrite for ${route}`);
  }
  assert.ok(rewriteSources.has('/studio'), 'vercel.json missing rewrite for /studio');
});

test('createRateLimiter enforces a strict maxEntries memory cap under distributed key floods', () => {
  const limiter = createRateLimiter(2, 60_000, 5);
  for (let i = 0; i < 12; i++) {
    const res = limiter.check(`ip-${i}`, 10_000 + i);
    assert.equal(res.allowed, true);
  }
  assert.equal(limiter.size(), 5);

  // Active rate-limited key stays refreshed and blocked when newer keys arrive
  assert.equal(limiter.check('ip-11', 10_020).allowed, true);
  assert.equal(limiter.check('ip-11', 10_021).allowed, false);
  assert.equal(limiter.check('ip-12', 10_022).allowed, true);
  assert.equal(limiter.check('ip-11', 10_023).allowed, false);
  assert.equal(limiter.size(), 5);
});

test('createVercelPostHandler provides GET health parity, 405/400/413 guards, and rightmost IP extraction', async () => {
  assert.equal(
    getVercelClientIp({
      headers: { 'x-vercel-forwarded-for': '10.0.0.1, 198.51.100.77' },
    }),
    '198.51.100.77',
  );
  assert.equal(
    getVercelClientIp({
      headers: { 'x-real-ip': '203.0.113.9' },
    }),
    '203.0.113.9',
  );

  assert.deepEqual(parseVercelJsonBody('{"ok":true}'), { ok: true, value: { ok: true } });
  assert.deepEqual(parseVercelJsonBody('{broken'), {
    ok: false,
    status: 400,
    error: 'invalid_json',
  });
  assert.deepEqual(parseVercelJsonBody('x'.repeat(2048), 1024), {
    ok: false,
    status: 413,
    error: 'payload_too_large',
  });

  const makeMockRes = () => {
    const headers: Record<string, string> = {};
    let statusCode = 0;
    let payload: unknown = null;
    const res = {
      status(code: number) {
        statusCode = code;
        return res;
      },
      setHeader(name: string, value: string) {
        headers[name] = value;
      },
      json(body: unknown) {
        payload = body;
      },
      read() {
        return { statusCode, headers, payload };
      },
    };
    return res;
  };

  let receivedIp = '';
  const handler = createVercelPostHandler({
    service: 'chat',
    healthPayload: { mode: 'hybrid' },
    handlePost: async ({ body, clientIp }) => {
      receivedIp = clientIp;
      return {
        status: 200,
        headers: { 'X-Test-Header': 'ok' },
        body: { echoed: body },
      };
    },
  });

  // GET health parity
  const getRes = makeMockRes();
  await handler({ method: 'GET', headers: {} }, getRes);
  assert.equal(getRes.read().statusCode, 200);
  assert.deepEqual(getRes.read().payload, { ok: true, service: 'chat', mode: 'hybrid' });
  assert.equal(getRes.read().headers['Cache-Control'], 'no-store, max-age=0');
  assert.equal(getRes.read().headers['X-Content-Type-Options'], 'nosniff');

  // 405 on unsupported method
  const delRes = makeMockRes();
  await handler({ method: 'DELETE', headers: {} }, delRes);
  assert.equal(delRes.read().statusCode, 405);
  assert.equal(delRes.read().headers.Allow, 'GET, POST');

  // 400 on malformed JSON string
  const badJsonRes = makeMockRes();
  await handler({ method: 'POST', headers: {}, body: '{bad' }, badJsonRes);
  assert.equal(badJsonRes.read().statusCode, 400);
  assert.deepEqual(badJsonRes.read().payload, { error: 'invalid_json' });

  // 200 POST delegation + custom header propagation
  const postRes = makeMockRes();
  await handler(
    {
      method: 'POST',
      headers: { 'x-vercel-forwarded-for': '1.2.3.4, 198.51.100.88' },
      body: { message: 'hello' },
    },
    postRes,
  );
  assert.equal(receivedIp, '198.51.100.88');
  assert.equal(postRes.read().statusCode, 200);
  assert.equal(postRes.read().headers['X-Test-Header'], 'ok');
  assert.deepEqual(postRes.read().payload, { echoed: { message: 'hello' } });
});

test('ambientScrollProgress maps subpage scroll smoothly inside the orbital brass range below flowMix', () => {
  assert.equal(ambientScrollProgress(0, 2000, 800), 0.16);
  assert.equal(ambientScrollProgress(600, 2000, 800), 0.26);
  assert.equal(ambientScrollProgress(1200, 2000, 800), 0.36);
  // Clamps out-of-range scroll values and safely handles short pages
  assert.equal(ambientScrollProgress(-200, 2000, 800), 0.16);
  assert.equal(ambientScrollProgress(5000, 2000, 800), 0.36);
  assert.equal(ambientScrollProgress(100, 600, 800), 0.16);
  // Never triggers the Approach flow-node overlay band
  for (const scrollY of [0, 300, 600, 900, 1200]) {
    const pp = ambientScrollProgress(scrollY, 2000, 800);
    assert.equal(flowMix(pp), 0);
  }
});


