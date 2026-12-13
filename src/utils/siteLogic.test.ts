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
import { matchFaq, unknownPrice } from '../lib/assistant/kb';
import {
  clampZoom,
  getNextZoom,
  LIGHTBOX_MAX_ZOOM,
  LIGHTBOX_MIN_ZOOM,
  stepLightboxIndex,
} from './lightboxLogic';
import { filterFaqItems, toggleFaqItem } from './faqLogic';
import { en } from '../content/en';

test('parseRoute and normalizeRoute map valid routes, /work/:slug, and defaults cleanly', () => {
  assert.equal(normalizeRoute('/'), '/');
  assert.equal(normalizeRoute('/approach/'), '/approach');
  assert.equal(normalizeRoute('/services/'), '/services');
  assert.equal(normalizeRoute('/work'), '/work');
  assert.equal(normalizeRoute('/pricing'), '/pricing');
  assert.equal(normalizeRoute('/blog'), '/blog');
  assert.equal(normalizeRoute('/contact'), '/contact');
  assert.equal(normalizeRoute('/about'), '/about');
  assert.equal(normalizeRoute('/unknown'), '/');

  assert.deepEqual(parseRoute('/work/shonchoy'), { route: '/work', workSlug: 'shonchoy' });
  assert.deepEqual(parseRoute('/work/rollers-republic/'), { route: '/work', workSlug: 'rollers-republic' });
  assert.deepEqual(parseRoute('/work/nonexistent'), { route: '/work', workSlug: null });

  assert.match(getPageTitle('/approach'), /Approach/);
  assert.match(getPageTitle('/work'), /Selected Work/);
  assert.match(getPageTitle('/work', 'shonchoy'), /Shonchoy/);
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

test('validateContactBrief catches blank submissions and formats structured WhatsApp URLs', () => {
  const invalid = validateContactBrief(' ', 'hi');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.need);

  const valid = validateContactBrief('Tariq', 'Automate invoice intake into our ERP.');
  assert.equal(valid.valid, true);
  const href = buildContactWhatsAppHref('Tariq', 'Automate invoice intake into our ERP.', {
    workType: 'AI integration or automation',
    timeframe: 'In 1–3 months',
  });
  assert.match(href, /wa\.me\/8801718463471/);
  assert.match(decodeURIComponent(href), /AI integration or automation/);
  assert.match(decodeURIComponent(href), /In 1–3 months/);
});

test('assistant KB FAQ matching and price hallucination guard work accurately', () => {
  const priceMatch = matchFaq('Compare website packages');
  assert.equal(priceMatch.id, 'price');
  assert.match(priceMatch.reply, /৳10,000/);
  assert.match(priceMatch.reply, /৳25,000/);
  assert.match(priceMatch.reply, /৳45,000/);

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
