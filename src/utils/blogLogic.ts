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
    title: "Why a draft order needs a person",
    author: 'Hope Theory Labs',
    date: '2026-11-15',
    updatedAt: '2026-12-29',
    category: 'AI',
    tag: 'AI',
    featured: true,
    excerpt: "A customer wants two blue T-shirts. The missing size matters more than a confident reply.",
    content: `## Start with the exact request

Keep the original message alongside any extracted fields. Record two shirts, blue, size unknown. Ask for the size before checking available stock. A draft must never invent a choice for the buyer.

## Test the awkward case

Suppose the customer asks for large and there is only one left. Hold both items. A staff member can offer a different size or a later delivery. Ask for agreement before changing the order.

## Decide what to measure

Count incomplete drafts that reached packing, record the reason and compare against the previous process. Use sample orders first. Remove personal details before sharing examples.`,
  },
  {
    id: 'post-wrapping-legacy-erps',
    slug: 'wrapping-legacy-erps-and-spreadsheets-one-workflow-at-a-time',
    title: "Connect a spreadsheet to an ERP one step at a time",
    author: 'Hope Theory Labs',
    date: '2026-11-12',
    updatedAt: '2026-12-29',
    category: 'Engineering',
    tag: 'Engineering',
    featured: true,
    excerpt: "Choose a read-only lookup before letting another system change stock.",
    content: `## Find the source of truth

If the sheet and the stock ledger disagree, decide which one wins. Give each product a stable identifier and include the time of the last update in the result.

## Test a read before a write

Use a sample product that appears twice. Check whether the lookup returns both records or silently picks the first. Route ambiguous matches to a reviewer.

## Plan for interruptions

If a lookup fails, label stock unknown. Keep a record of the failed request so staff can retry it later without creating a duplicate order.`,
  },
  {
    id: 'post-fixed-scope-own-your-keys',
    slug: 'fixed-scope-milestones-and-owning-your-keys-from-day-one',
    title: "What to agree before starting a website project",
    author: 'Hope Theory Labs',
    date: '2026-11-08',
    updatedAt: '2026-12-29',
    category: 'Company',
    tag: 'Company',
    featured: true,
    excerpt: "Put the scope, payment stages and account access in writing.",
    content: `## Write down what counts as finished

List the pages, who supplies the copy and which phone and browser combinations matter. Agree how a customer will contact you if a form fails.

## Review the payment stages

For our website packages, the stages are 50% at kickoff, 25% at design approval and 25% before launch. Discuss custom software separately.

## Check the handover

Identify who controls the domain, code and hosting. Record renewal costs, support dates and how changes are approved. Keep credentials in a secure account.`,
  },
  {
    id: 'post-rollers-republic-concept-study',
    slug: 'concept-first-engineering-rollers-republic-mobile-checkout-study',
    title: "A mobile checkout concept for WhatsApp",
    author: 'Hope Theory Labs',
    date: '2026-10-29',
    updatedAt: '2026-12-29',
    category: 'Case Studies',
    tag: 'Case Studies',
    featured: true,
    excerpt: "A design exercise in keeping an order editable before the buyer sends it.",
    content: `## Make the handoff visible

Show the item, quantity and subtotal together. If delivery is extra, label that before the shopper leaves the page.

## Walk through a correction

Add two items. Remove one and check that both the subtotal and draft message change. Return to the basket without sending. The shopper should still be able to correct it.

## Separate intent from confirmation

An opened chat does not prove a sale. A staff member still needs to check stock and the delivery address. This is a concept exercise with sample data.`,
  },
  {
    id: 'post-whatsapp-catalog-vs-heavy-ecommerce',
    slug: 'when-a-25k-whatsapp-catalog-beats-heavy-ecommerce-builders',
    title: "When a catalogue is enough",
    author: 'Hope Theory Labs',
    date: '2026-10-18',
    updatedAt: '2026-12-29',
    category: 'Websites',
    tag: 'Websites',
    excerpt: "Choose a website by following what happens after an enquiry.",
    content: `## Follow one order

If a staff member confirms every order, the website can focus on clear item details, visible pricing and a message the customer can review. A catalogue does not need to pretend it reserves stock.

## Look for repeated manual steps

Ask the person who packs the order where they retype product codes and delivery details. Try a structured draft before adding another system.

## Decide when to connect inventory

If two channels sell the last unit at the same time, discuss reservations, cancellation and stock reconciliation. A larger storefront alone will not solve that problem.`,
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
