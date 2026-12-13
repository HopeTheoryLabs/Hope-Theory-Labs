import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { en } from './src/content/en.js';
import {
  buildSystemPrompt,
  HANDOFF_REPLY,
  hasBangla,
  matchFaq,
  unknownPrice,
  WHATSAPP,
} from './src/lib/assistant/kb.js';
import {
  deriveExcerpt,
  INITIAL_BLOG_POSTS,
  normalizeBlogPost,
  slugifyTitle,
  sortBlogPostsDesc,
  validateBlogPostInput,
  validateNewsletterEmail,
  type BlogPost,
} from './src/utils/blogLogic.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BLOG_STORE_PATH = path.resolve(__dirname, 'data', 'blog-posts.json');
const NEWSLETTER_STORE_PATH = path.resolve(__dirname, 'data', 'newsletter-subscribers.json');

interface NewsletterSubscriber {
  email: string;
  subscribedAt: string;
}

function loadSubscribers(): NewsletterSubscriber[] {
  try {
    if (fs.existsSync(NEWSLETTER_STORE_PATH)) {
      const raw = fs.readFileSync(NEWSLETTER_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is NewsletterSubscriber =>
            Boolean(item && typeof item.email === 'string' && typeof item.subscribedAt === 'string'),
        );
      }
    }
  } catch {
    // Fall back to empty subscriber list
  }
  return [];
}

function saveSubscribers(subscribers: NewsletterSubscriber[]): void {
  try {
    const dir = path.dirname(NEWSLETTER_STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(NEWSLETTER_STORE_PATH, JSON.stringify(subscribers, null, 2), 'utf8');
  } catch {
    // Keep serving from memory if disk write is restricted
  }
}

function loadBlogPosts(): BlogPost[] {
  try {
    if (fs.existsSync(BLOG_STORE_PATH)) {
      const raw = fs.readFileSync(BLOG_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return sortBlogPostsDesc(parsed.map((item) => normalizeBlogPost(item as BlogPost)));
      }
    }
  } catch {
    // Fall back to initial seeded posts
  }
  saveBlogPosts(INITIAL_BLOG_POSTS);
  return sortBlogPostsDesc(INITIAL_BLOG_POSTS);
}

function saveBlogPosts(posts: BlogPost[]): void {
  try {
    const dir = path.dirname(BLOG_STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(BLOG_STORE_PATH, JSON.stringify(sortBlogPostsDesc(posts), null, 2), 'utf8');
  } catch {
    // Keep serving from memory if disk write is restricted
  }
}

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d][\d\s()\-]{6,19}$/;

function sanitizeReply(reply: string): string {
  return reply
    .replace(/\*\*|__|`/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s{3,}/g, ' ')
    .trim()
    .slice(0, 1200);
}

async function askGemini(
  turns: Array<{ role: 'user' | 'assistant'; content: string }>,
  system: string,
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const history = turns.slice(0, -1).map((t) => ({
      role: t.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: t.content.slice(0, 1000) }],
    }));
    const latest = turns[turns.length - 1]?.content ?? '';
    const chat = ai.chats.create({
      model: 'gemini-3.1-flash-lite',
      history,
      config: { systemInstruction: system },
    });
    const response = await chat.sendMessage({ message: latest.slice(0, 1000) });
    return response.text?.trim() || null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  let blogPosts: BlogPost[] = loadBlogPosts();
  let subscribers: NewsletterSubscriber[] = loadSubscribers();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'hope-theory-labs', timestamp: new Date().toISOString() });
  });

  app.get('/api/posts', (_req, res) => {
    res.json({ posts: sortBlogPostsDesc(blogPosts) });
  });

  app.post('/api/posts', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawCat =
      typeof body?.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 32)
        : typeof body?.tag === 'string' && body.tag.trim()
          ? body.tag.trim().slice(0, 32)
          : 'Engineering';
    const draft = {
      title: typeof body?.title === 'string' ? body.title.trim().slice(0, 140) : '',
      author: typeof body?.author === 'string' ? body.author.trim().slice(0, 80) : '',
      date:
        typeof body?.date === 'string' && body.date.trim()
          ? body.date.trim().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
      category: rawCat,
      content: typeof body?.content === 'string' ? body.content.trim().slice(0, 15000) : '',
    };
    const check = validateBlogPostInput(draft);
    if (!check.valid) {
      res.status(400).json({ error: 'validation_failed', errors: check.errors });
      return;
    }

    const baseSlug = slugifyTitle(draft.title);
    const id = `post-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const slugExists = blogPosts.some((p) => p.slug === baseSlug);
    const newPost: BlogPost = {
      id,
      slug: slugExists ? `${baseSlug}-${id.slice(-4)}` : baseSlug,
      title: draft.title,
      author: draft.author,
      date: draft.date,
      category: draft.category,
      tag: draft.category,
      featured: Boolean(body?.featured),
      excerpt: deriveExcerpt(draft.content),
      content: draft.content,
      updatedAt: new Date().toISOString(),
    };

    blogPosts = sortBlogPostsDesc([newPost, ...blogPosts]);
    saveBlogPosts(blogPosts);
    res.status(201).json({ post: newPost });
  });

  app.put('/api/posts/:id', (req, res) => {
    const { id } = req.params;
    const existing = blogPosts.find((p) => p.id === id);
    if (!existing) {
      res.status(404).json({ error: 'not_found' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const nextCat =
      typeof body?.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 32)
        : typeof body?.tag === 'string' && body.tag.trim()
          ? body.tag.trim().slice(0, 32)
          : existing.category || existing.tag || 'Engineering';
    const draft = {
      title: typeof body?.title === 'string' ? body.title.trim().slice(0, 140) : existing.title,
      author: typeof body?.author === 'string' ? body.author.trim().slice(0, 80) : existing.author,
      date: typeof body?.date === 'string' ? body.date.trim().slice(0, 10) : existing.date,
      category: nextCat,
      content: typeof body?.content === 'string' ? body.content.trim().slice(0, 15000) : existing.content,
    };

    const check = validateBlogPostInput(draft);
    if (!check.valid) {
      res.status(400).json({ error: 'validation_failed', errors: check.errors });
      return;
    }

    const updated: BlogPost = {
      ...existing,
      title: draft.title,
      author: draft.author,
      date: draft.date,
      category: draft.category,
      tag: draft.category,
      featured: typeof body?.featured === 'boolean' ? body.featured : Boolean(existing.featured),
      excerpt: deriveExcerpt(draft.content),
      content: draft.content,
      updatedAt: new Date().toISOString(),
    };

    blogPosts = sortBlogPostsDesc(blogPosts.map((p) => (p.id === id ? updated : p)));
    saveBlogPosts(blogPosts);
    res.json({ post: updated });
  });

  app.delete('/api/posts/:id', (req, res) => {
    const { id } = req.params;
    const exists = blogPosts.some((p) => p.id === id);
    if (!exists) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    blogPosts = blogPosts.filter((p) => p.id !== id);
    saveBlogPosts(blogPosts);
    res.json({ ok: true, id });
  });

  app.get('/api/newsletter', (_req, res) => {
    res.json({ ok: true, count: subscribers.length });
  });

  app.post('/api/newsletter', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawEmail = typeof body?.email === 'string' ? body.email : '';
    const check = validateNewsletterEmail(rawEmail);
    if (!check.valid) {
      res.status(400).json({ ok: false, error: 'invalid_email', message: check.error });
      return;
    }

    const exists = subscribers.some((s) => s.email === check.email);
    if (exists) {
      res.json({
        ok: true,
        subscribed: true,
        alreadySubscribed: true,
        count: subscribers.length,
        message: "You're already subscribed for studio notes.",
      });
      return;
    }

    const entry: NewsletterSubscriber = {
      email: check.email,
      subscribedAt: new Date().toISOString(),
    };
    subscribers = [entry, ...subscribers];
    saveSubscribers(subscribers);

    res.status(201).json({
      ok: true,
      subscribed: true,
      alreadySubscribed: false,
      count: subscribers.length,
      message: 'Subscribed — new engineering & case study notes will arrive in your inbox.',
    });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body as {
        messages?: Array<{ role?: unknown; content?: unknown }>;
        message?: unknown;
      };

      const turns: Array<{ role: 'user' | 'assistant'; content: string }> = [];
      if (Array.isArray(body?.messages)) {
        for (const item of body.messages.slice(-12)) {
          if (!item || typeof item !== 'object') continue;
          const role = item.role;
          const content = typeof item.content === 'string' ? item.content.trim() : '';
          if ((role === 'user' || role === 'assistant') && content) {
            if (role === 'user' && content.length > 1000) {
              res.status(400).json({ error: 'too_long', message: en.assistant.tooLong });
              return;
            }
            turns.push({ role, content });
          }
        }
      } else if (typeof body?.message === 'string' && body.message.trim()) {
        turns.push({ role: 'user', content: body.message.trim().slice(0, 1000) });
      }

      const last = turns[turns.length - 1];
      if (!last || last.role !== 'user') {
        res.status(400).json({ error: 'bad_request' });
        return;
      }

      const lang = hasBangla(last.content) ? 'bn' : 'en';
      let reply = await askGemini(turns, buildSystemPrompt());
      let source = 'gemini';

      if (!reply) {
        const faq = matchFaq(last.content);
        reply = faq.reply;
        source = `faq:${faq.id}`;
      }

      if (unknownPrice(reply)) {
        reply = HANDOFF_REPLY;
        source = 'guard';
      }

      const clean = sanitizeReply(reply) || HANDOFF_REPLY;
      res.json({ reply: clean, source, lang });
    } catch {
      res.json({ reply: HANDOFF_REPLY, source: 'handoff', lang: 'en' });
    }
  });

  app.post('/api/lead', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'bad_request' });
      return;
    }

    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.json({ ok: true, saved: false, notified: false });
      return;
    }

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const contact = typeof body.contact === 'string' ? body.contact.trim().slice(0, 120) : '';
    const need = typeof body.need === 'string' ? body.need.trim().slice(0, 600) : '';

    if (!name || !contact || !need) {
      res.status(400).json({ error: 'missing_fields', message: en.assistant.enquiry.required });
      return;
    }

    if (!EMAIL_RE.test(contact) && !PHONE_RE.test(contact)) {
      res.status(400).json({ error: 'bad_contact', message: en.assistant.enquiry.required });
      return;
    }

    const message = `Hi Hope Theory Labs, I'm ${name}. ${need} Contact: ${contact}`;
    const whatsapp = `${WHATSAPP}?text=${encodeURIComponent(message)}`;
    res.json({ ok: true, saved: true, notified: false, whatsapp });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hope Theory Labs server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
