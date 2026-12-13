export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  author: string;
  date: string;
  category: string;
  tag?: string;
  featured?: boolean;
  status?: 'published' | 'draft';
  excerpt: string;
  content: string;
  updatedAt: string;
}

export interface BlogPostDraft {
  title: string;
  author: string;
  date: string;
  category: string;
  featured?: boolean;
  content: string;
}

export type InlineSegment =
  | { type: 'text'; value: string }
  | { type: 'strong'; value: string }
  | { type: 'em'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; segments: InlineSegment[] }
  | { type: 'paragraph'; segments: InlineSegment[] }
  | { type: 'blockquote'; segments: InlineSegment[] }
  | { type: 'list'; ordered: boolean; items: InlineSegment[][] }
  | { type: 'code'; lang: string; code: string }
  | { type: 'hr' };

export const BLOG_CATEGORIES = ['All', 'Engineering', 'AI', 'Case Studies', 'Company', 'Websites'] as const;

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: 'post-human-in-the-loop-ai',
    slug: 'human-in-the-loop-ai-why-agents-draft-decisions-not-auto-send',
    title: 'Human-in-the-loop AI: why agents should draft decisions, not auto-send them',
    author: 'Fahad Ibrahim',
    date: '2026-11-15',
    category: 'AI',
    tag: 'AI',
    featured: true,
    excerpt:
      'In production workflows, unchecked AI autonomy breaks financial controls and customer trust. Gate every irreversible action behind structured human approval.',
    content: `## Where production AI actually breaks

Most teams ask for an autonomous agent on week one—an assistant that reads emails, updates ERP inventory, quotes custom orders, and replies to buyers automatically. Then reality hits: one misunderstood price exception or hallucinated policy term reaches a paying customer before anyone notices.

Generic chatbots also fail because they treat retrieved text like truth without tracking permissions or confidence. When customer records, spreadsheets, and invoices disagree, guessing fast creates expensive cleanup work.

### Checkpointed execution instead of blind autonomy

When we integrate LLMs inside operational workflows, **Human-in-the-Loop (HITL)** works as a runtime control plane rather than an afterthought:

1. **Ground every claim in verified records**: retrieve strictly from indexed catalogs, contracts, or stock endpoints you control—with citations attached.
2. **Pause before side effects**: let the model prepare a draft purchase order, refund summary, or WhatsApp reply, then checkpoint state before execution.
3. **Compress context for 15-second review**: show the human reviewer only the diff, source lines, and confidence flags needed to approve or edit in one tap.

\`\`\`txt
Incoming Request -> Grounded Retrieval -> Draft Action -> [Human Sign-Off] -> Commit to ERP / CRM
\`\`\`

### Evaluators that catch drift before customers do

Production assistants require two separate checks:

- **Retrieval accuracy**: did the pipeline pull the latest pricing table or policy revision in top results?
- **Faithfulness & policy rules**: did the output obey forbidden-discount rules, margin floors, and segregation of duties?

When AI drafts fast and your team approves what matters, automation speeds up operations without gambling with client trust. To scope a grounded workflow inside your stack, [explore how we build AI systems](/services).`,
    updatedAt: '2026-11-15T10:30:00.000Z',
  },
  {
    id: 'post-wrapping-legacy-erps',
    slug: 'wrapping-legacy-erps-and-spreadsheets-one-workflow-at-a-time',
    title: 'Wrapping legacy ERPs and spreadsheets—one workflow at a time',
    author: 'Fahad Ibrahim',
    date: '2026-11-12',
    category: 'Engineering',
    tag: 'Engineering',
    featured: true,
    excerpt:
      'Full system rewrites stall for years and overrun budgets. Adding a clean API facade over your existing billing and inventory tools unlocks automation in weeks.',
    content: `## Why "rip and replace" stalls mid-flight

Established companies rarely run on a single modern database. Critical truth usually sits across an aging accounting server, vendor Excel sheets, WhatsApp dispatch groups, and local POS terminals that were never built with clean REST APIs.

Replacing all of that in one multi-year rewrite looks tidy on slides—until everyday operations refuse to pause while software is rebuilt. Staff stay on spreadsheets because daily invoicing cannot stop.

### The API facade pattern in production

Instead of tearing out working billing cores, forward-deployed teams modernize **one operational bottleneck at a time**:

- Map the exact workflow end to end with the people who reconcile numbers daily
- Wrap fragile exports, SQL tables, or webhook gaps behind a typed \`integration service\` with audit logs
- Sync a single reliable source of truth between inventory, CRM follow-ups, and customer portals
- Measure cycle time saved on that one loop before touching the next department

> You do not need to rebuild your entire back office to connect your data. You need clean seams between the tools your team already relies on.

### Built inside your workflow, not from a distance

Traditional briefs sent to outside agencies miss the unwritten workarounds teams use every afternoon. Working side by side inside the real workflow surfaces edge cases early—whether that means Dhaka courier manifest syncing or global B2B order approvals—and keeps delivery tightly scoped.`,
    updatedAt: '2026-11-12T14:15:00.000Z',
  },
  {
    id: 'post-fixed-scope-own-your-keys',
    slug: 'fixed-scope-milestones-and-owning-your-keys-from-day-one',
    title: 'Fixed-scope milestones and owning your keys from day one',
    author: 'Fahad Ibrahim',
    date: '2026-11-08',
    category: 'Company',
    tag: 'Company',
    featured: true,
    excerpt:
      'No hidden monthly platform tax and no hostage domains. How Hope Theory Labs structures fixed taka packages, custom discovery, and founder-led delivery.',
    content: `## The hidden cost of agency lock-in

Too many businesses discover after launch that they do not control their own domain registrar, cloud hosting billing, or source repository. When simple text updates require waiting a week or paying an unexplained monthly fee, software becomes a liability instead of an asset.

### Our operating rules at Hope Theory Labs

We run a studio where incentives stay simple and transparent for both small shops in Dhaka and software teams abroad:

- **Domain and hosting stay at cost in your name**: every credential, repository, and server account belongs to you from day one.
- **No made-up price ranges for custom work**: forward-deployed engineering, AI automation, and enterprise integrations are quoted only after workflow discovery—never guessed to win a call.
- **Founder-led execution**: the person scoping your problem in discovery is the engineer shipping code to production. Outside specialists join only when a build genuinely calls for them.

### Clear 50 / 25 / 25 milestones for website builds

Our standard website packages follow a fixed three-part payment structure with zero recurring studio fees:

1. **50% Deposit** once you test our free concept pitch on your own phone and decide to proceed.
2. **25% Approval** when the staging build matches your catalog and workflow review.
3. **25% Launch** right before connecting your live domain and handing over control.

If you want ongoing monitoring, updates, and iterative improvements afterward, we put a written **Managed Engineering** scope in place—only when you actually want it.`,
    updatedAt: '2026-11-08T12:00:00.000Z',
  },
  {
    id: 'post-rollers-republic-concept-study',
    slug: 'concept-first-engineering-rollers-republic-mobile-checkout-study',
    title: 'Concept-first engineering: inside the Rollers Republic mobile checkout test',
    author: 'Fahad Ibrahim',
    date: '2026-10-29',
    category: 'Case Studies',
    tag: 'Case Studies',
    featured: true,
    excerpt:
      'Instead of pitching wireframes, we built an interactive phone catalog from a real Dhaka inventory to test one-tap WhatsApp ordering before any contract.',
    content: `## Proving usability before asking for a taka

Before a business spends money on a new storefront, two things matter more than mockups: how fast products load on mobile data, and how few taps it takes a buyer to send a complete order.

For **Rollers Republic**—explicitly labelled as a *Concept pitch* built from their public product catalog—we skipped static slides and built a live mobile storefront prototype you can tap through directly on our [Work showcase](/#work).

### Designing around how Dhaka buyers actually order

Social commerce customers arriving from Instagram or Facebook expect immediate answers without creating yet another password:

- **Zero-login basket state**: shoppers tap \`+ ADD\` beside papers or filter tips and increment quantities directly inline
- **Deterministic WhatsApp payload**: tapping *Order on WhatsApp* opens a prefilled message listing exact items, counts, and Cash on Delivery intent
- **Zero wasted screen chrome**: built to feel instant inside in-app browsers where connection speeds dip

\`\`\`text
Customer Taps "+ ADD" (2 items)
  -> Cart State Updates Locally
  -> Opens wa.me Intent: "Hi! I'd like to order: 1 × RAW Classic papers, 1 × Rizla filter tips. Cash on delivery."
\`\`\`

### What changes between concept and production

A concept proves speed and buyer flow. Moving to production deploys on the merchant's own domain with complete SKU management, optional bKash/Nagad verification, and courier tracking—with clean handover and full merchant ownership.`,
    updatedAt: '2026-10-29T16:40:00.000Z',
  },
  {
    id: 'post-whatsapp-catalog-vs-heavy-ecommerce',
    slug: 'when-a-25k-whatsapp-catalog-beats-heavy-ecommerce-builders',
    title: 'Speed on mobile data: when a ৳25k WhatsApp catalog beats heavy store builders',
    author: 'Fahad Ibrahim',
    date: '2026-10-18',
    category: 'Websites',
    tag: 'Websites',
    excerpt:
      'Bloated multi-step checkouts cut mobile social commerce conversion in half. Know when to ship a fast Counter catalog and when to upgrade to Showroom.',
    content: `## The five-second mobile threshold

In Dhaka, most retail discovery starts inside Facebook or Instagram feeds on a phone screen over variable mobile data. When clicking *Shop Now* triggers a 4MB page builder, popup cookie banners, and a mandatory five-screen signup wall, half of ready buyers drop off and go back to messaging in DMs.

A fast website does not need to imitate an enterprise marketplace to lift sales—it needs to eliminate friction between product discovery and order confirmation.

### Choosing the right tier for your daily order volume

We separated our standard website packages from custom AI work so small businesses never overbuy heavy infrastructure too early:

- **Starter (৳10,000)**: One clean mobile-first page—your offer, photos, map location, call and WhatsApp buttons, ready in ~5 days. Ideal for clinics, cafés, and local services.
- **Counter (৳25,000 · ৳15,000 Founding)**: A full mobile catalog where buyers tap items and send structured Cash on Delivery orders straight to your WhatsApp. Fast to load and easy to update yourself.
- **Showroom (৳45,000)**: Full WooCommerce store admin for stock levels and coupons, **bKash/Nagad** gateways, **Pathao/Steadfast/RedX** courier integration, Search Console SEO, and a grounded AI assistant for product Q&A.

> Stay light while closing under 20–30 daily orders over WhatsApp; graduate to Showroom when inventory tracking and courier manifests become your daily bottleneck.

Ready to compare exact 50 / 25 / 25 milestone breakdowns? Try our interactive estimator on the [website packages page](/pricing).`,
    updatedAt: '2026-10-18T09:00:00.000Z',
  },
];

export function getPostCategory(post: Pick<BlogPost, 'category' | 'tag'>): string {
  return (post.category || post.tag || 'Engineering').trim();
}

export function normalizeBlogPost(
  post: Partial<BlogPost> &
    Pick<BlogPost, 'id' | 'slug' | 'title' | 'author' | 'date' | 'excerpt' | 'content' | 'updatedAt'>,
): BlogPost {
  const category = (post.category || post.tag || 'Engineering').trim();
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    author: post.author,
    date: post.date,
    category,
    tag: category,
    featured: Boolean(post.featured),
    excerpt: post.excerpt,
    content: post.content,
    updatedAt: post.updatedAt,
  };
}

export function getAvailableCategories(posts: BlogPost[]): string[] {
  const seen = new Set<string>(BLOG_CATEGORIES);
  for (const post of posts) {
    const cat = getPostCategory(post);
    if (cat) seen.add(cat);
  }
  return Array.from(seen);
}

export function getFeaturedOrLatestPosts(posts: BlogPost[], limit = 5): BlogPost[] {
  const sorted = sortBlogPostsDesc(posts);
  const featured = sorted.filter((p) => p.featured);
  if (featured.length >= limit) return featured.slice(0, limit);
  const rest = sorted.filter((p) => !p.featured);
  return [...featured, ...rest].slice(0, limit);
}

export function validateNewsletterEmail(rawEmail: string): { valid: boolean; email: string; error?: string } {
  const email = rawEmail.trim().toLowerCase();
  if (!email) {
    return { valid: false, email: '', error: 'Please enter your email address.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    return { valid: false, email, error: 'Please enter a valid email address (e.g. name@company.com).' };
  }
  return { valid: true, email };
}

export function slugifyTitle(title: string): string {
  const clean = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return clean || `post-${Date.now()}`;
}

export function countMarkdownWords(markdown: string): number {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[a-zA-Z0-9_-]*/g, ' ').replace(/```/g, ' '))
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*`_\-|]/g, ' ')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function estimateReadMinutes(markdown: string, wordsPerMinute = 200): number {
  const words = countMarkdownWords(markdown);
  if (words === 0) return 1;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}

export function formatReadTimeLabel(markdown: string, wordsPerMinute = 200): string {
  return `${estimateReadMinutes(markdown, wordsPerMinute)} min read`;
}

export function deriveExcerpt(markdown: string, maxLength = 155): string {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/^[-*]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (stripped.length <= maxLength) return stripped;
  return `${stripped.slice(0, maxLength - 1).trimEnd()}…`;
}

export function validateBlogPostInput(input: BlogPostDraft): {
  valid: boolean;
  errors: Partial<Record<keyof BlogPostDraft, string>>;
} {
  const errors: Partial<Record<keyof BlogPostDraft, string>> = {};
  if (input.title.trim().length < 3) {
    errors.title = 'Please enter a title (at least 3 characters).';
  }
  if (input.author.trim().length < 2) {
    errors.author = 'Please enter an author name.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date.trim())) {
    errors.date = 'Please pick a valid YYYY-MM-DD date.';
  }
  if (input.category.trim().length < 2) {
    errors.category = 'Please select or enter a category.';
  }
  if (input.content.trim().length < 12) {
    errors.content = 'Please write at least a short paragraph of markdown content.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function sortBlogPostsDesc(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function filterBlogPosts(posts: BlogPost[], query: string, category: string): BlogPost[] {
  const q = query.trim().toLowerCase();
  const normalizedCategory = category.trim().toLowerCase();
  return sortBlogPostsDesc(posts).filter((post) => {
    const postCat = getPostCategory(post).toLowerCase();
    const catMatch = !normalizedCategory || normalizedCategory === 'all' || postCat === normalizedCategory;
    if (!catMatch) return false;
    if (!q) return true;
    return (
      post.title.toLowerCase().includes(q) ||
      post.author.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q) ||
      post.content.toLowerCase().includes(q) ||
      postCat.includes(q)
    );
  });
}

function isSafeHref(rawHref: string): boolean {
  const href = rawHref.trim();
  return (
    href.startsWith('/') ||
    href.startsWith('#') ||
    href.startsWith('https://') ||
    href.startsWith('http://') ||
    href.startsWith('mailto:')
  );
}

export function parseInlineMarkdown(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const tokenRe = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push({ type: 'strong', value: token.slice(2, -2) });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      segments.push({ type: 'em', value: token.slice(1, -1) });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      segments.push({ type: 'code', value: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const splitIdx = token.indexOf('](');
      const label = token.slice(1, splitIdx);
      const href = token.slice(splitIdx + 2, -1);
      if (isSafeHref(href)) {
        segments.push({ type: 'link', label, href: href.trim() });
      } else {
        segments.push({ type: 'text', value: label });
      }
    }
    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: 'text', value: text }];
}

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, segments: parseInlineMarkdown(headingMatch[2]) });
      i++;
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', segments: parseInlineMarkdown(quoteLines.join(' ')) });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: InlineSegment[][] = [];
      while (i < lines.length && /^[-*]\s+/.test((lines[i] ?? '').trim())) {
        items.push(parseInlineMarkdown((lines[i] ?? '').trim().replace(/^[-*]\s+/, '')));
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineSegment[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push(parseInlineMarkdown((lines[i] ?? '').trim().replace(/^\d+\.\s+/, '')));
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const curr = (lines[i] ?? '').trim();
      if (
        !curr ||
        curr.startsWith('```') ||
        /^#{1,3}\s+/.test(curr) ||
        curr.startsWith('>') ||
        /^[-*]\s+/.test(curr) ||
        /^\d+\.\s+/.test(curr) ||
        /^---+$/.test(curr)
      ) {
        break;
      }
      paraLines.push(curr);
      i++;
    }
    blocks.push({ type: 'paragraph', segments: parseInlineMarkdown(paraLines.join(' ')) });
  }

  return blocks;
}
