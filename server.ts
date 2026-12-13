import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { en } from './src/content/en.js';
import {
  buildSystemPrompt,
  HANDOFF_REPLY,
  HANDOFF_REPLY_BN,
  hasBangla,
  IDENTITY_REPLY,
  IDENTITY_REPLY_BN,
  isIdentityQuestion,
  matchFaq,
  unknownPrice,
  WHATSAPP,
} from './src/lib/assistant/kb.js';
import {
  buildSecurityHeaders,
  createRateLimiter,
  fingerprintIp,
  injectRouteSeo,
  resolveRouteSeo,
} from './src/utils/serverHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d][\d\s()\-]{6,19}$/;

const WINDOW_MS = 10 * 60 * 1000;
const chatLimiter = createRateLimiter(20, WINDOW_MS);
const leadLimiter = createRateLimiter(5, WINDOW_MS);

function logEvent(event: string, fields: Record<string, string | number | boolean | null>): void {
  try {
    console.log(JSON.stringify({ event, ...fields }));
  } catch {
    /* ignore */
  }
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  return req.socket.remoteAddress || 'unknown';
}

function sanitizeReply(reply: string): string {
  return reply
    .replace(/\*\*|__|`/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/\s{3,}/g, ' ')
    .trim()
    .slice(0, 1200);
}

async function askGroq(
  turns: Array<{ role: 'user' | 'assistant'; content: string }>,
  system: string,
): Promise<string | null> {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return null;
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        temperature: 0.3,
        max_tokens: 320,
        messages: [{ role: 'system', content: system }, ...turns],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) {
      logEvent('chat.provider', { provider: 'groq', status: response.status });
      return null;
    }
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply = data.choices?.[0]?.message?.content?.trim();
    return reply || null;
  } catch {
    logEvent('chat.provider', { provider: 'groq', status: 0 });
    return null;
  }
}

let cachedGeminiClient: { key: string; client: GoogleGenAI } | null = null;

function getGeminiClient(apiKey: string): GoogleGenAI {
  if (cachedGeminiClient && cachedGeminiClient.key === apiKey) {
    return cachedGeminiClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  cachedGeminiClient = { key: apiKey, client };
  return client;
}

async function askGemini(
  turns: Array<{ role: 'user' | 'assistant'; content: string }>,
  system: string,
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const ai = getGeminiClient(apiKey);
    const history = turns.slice(0, -1).map((t) => ({
      role: t.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: t.content.slice(0, 1000) }],
    }));
    const latest = turns[turns.length - 1]?.content ?? '';
    const chat = ai.chats.create({
      model: 'gemini-4-hydrogen',
      history,
      config: {
        systemInstruction: system,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const response = await chat.sendMessage({ message: latest.slice(0, 1000) });
    return response.text?.trim() || null;
  } catch {
    logEvent('chat.provider', { provider: 'gemini', status: 0 });
    return null;
  }
}

function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function sendResendLeadEmail(lead: {
  name: string;
  contact: string;
  need: string;
  packageName?: string;
  lang: 'en' | 'bn';
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.LEAD_NOTIFY_EMAIL?.trim() || en.contact.email;
  const from = process.env.RESEND_FROM_EMAIL?.trim() || 'Hope Theory Labs <onboarding@resend.dev>';
  if (!apiKey || !to) return false;

  const lines = [
    `Name: ${lead.name}`,
    `Contact: ${lead.contact}`,
    `Needs: ${lead.need}`,
  ];
  if (lead.packageName) lines.push(`Interested in: ${lead.packageName}`);
  lines.push(`Language: ${lead.lang}`);
  lines.push('', 'Saved via Hope Theory Labs website.');

  const html = [
    `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;padding:20px;border:1px solid #e5e7eb;border-radius:10px;">`,
    `<p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#9a6f1f;">New Client Lead · Hope Theory Labs</p>`,
    `<h2 style="margin:0 0 16px;font-size:20px;color:#111827;">${escapeEmailHtml(lead.name)}</h2>`,
    `<p style="margin:0 0 8px;font-size:14px;color:#374151;"><strong>Contact:</strong> ${escapeEmailHtml(lead.contact)}</p>`,
    lead.packageName
      ? `<p style="margin:0 0 8px;font-size:14px;color:#374151;"><strong>Scope / Package:</strong> ${escapeEmailHtml(lead.packageName)}</p>`
      : '',
    `<p style="margin:0 0 8px;font-size:14px;color:#374151;"><strong>Language:</strong> ${escapeEmailHtml(lead.lang.toUpperCase())}</p>`,
    `<div style="margin:14px 0 0;padding:12px 14px;background:#f9fafb;border-radius:8px;font-size:14px;line-height:1.55;color:#111827;">${escapeEmailHtml(lead.need)}</div>`,
    `</div>`,
  ].join('');

  const safeSubjectName = lead.name.replace(/[\r\n]+/g, ' ').trim();
  const payload: Record<string, unknown> = {
    from,
    to: [to],
    subject: `New website enquiry — ${safeSubjectName}`,
    text: lines.join('\n'),
    html,
  };
  if (EMAIL_RE.test(lead.contact)) {
    payload.reply_to = lead.contact;
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      logEvent('lead.resend_error', { status: response.status });
    }
    return response.ok;
  } catch {
    logEvent('lead.resend_error', { status: 0 });
    return false;
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  const securityHeaders = buildSecurityHeaders(isProduction);
  app.use((_req, res, next) => {
    for (const [key, value] of Object.entries(securityHeaders)) {
      res.setHeader(key, value);
    }
    next();
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
        res.status(400).json({ error: 'invalid_json' });
        return;
      }
      if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
        res.status(413).json({ error: 'payload_too_large' });
        return;
      }
      if (req.originalUrl.startsWith('/api/')) {
        res.status(500).json({ error: 'server_error' });
        return;
      }
      next(err);
    },
  );

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.json({ ok: true, service: 'hope-theory-labs', timestamp: new Date().toISOString() });
  });

  app.get('/api/chat', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.json({ ok: true, service: 'chat' });
  });

  app.post('/api/chat', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    try {
      const ipKey = `chat:${fingerprintIp(getClientIp(req))}`;
      const limit = chatLimiter.check(ipKey);
      if (!limit.allowed) {
        logEvent('chat.limited', { retryAfterSec: limit.retryAfterSec });
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        res.status(429).json({ error: 'rate_limited', message: en.assistant.rateLimited });
        return;
      }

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
        if (body.message.trim().length > 1000) {
          res.status(400).json({ error: 'too_long', message: en.assistant.tooLong });
          return;
        }
        turns.push({ role: 'user', content: body.message.trim() });
      }

      const last = turns[turns.length - 1];
      if (!last || last.role !== 'user') {
        res.status(400).json({ error: 'bad_request' });
        return;
      }

      const lang = hasBangla(last.content) ? 'bn' : 'en';

      if (isIdentityQuestion(last.content)) {
        logEvent('chat.identity_guard', { lang });
        res.json({
          reply: lang === 'bn' ? IDENTITY_REPLY_BN : IDENTITY_REPLY,
          source: 'policy:identity',
          lang,
        });
        return;
      }

      const system = buildSystemPrompt();
      let reply = await askGroq(turns, system);
      let source = 'groq';

      if (!reply) {
        reply = await askGemini(turns, system);
        source = 'gemini';
      }

      if (!reply) {
        const faq = matchFaq(last.content);
        reply = faq.reply;
        source = `faq:${faq.id}`;
      }

      if (unknownPrice(reply)) {
        logEvent('chat.price_guard', { source });
        reply = lang === 'bn' ? HANDOFF_REPLY_BN : HANDOFF_REPLY;
        source = 'guard';
      }

      const clean = sanitizeReply(reply) || (lang === 'bn' ? HANDOFF_REPLY_BN : HANDOFF_REPLY);
      logEvent('chat.ok', { source, lang, turns: turns.length });
      res.json({ reply: clean, source, lang });
    } catch {
      logEvent('chat.crash', { status: 1 });
      res.json({ reply: HANDOFF_REPLY, source: 'handoff', lang: 'en' });
    }
  });

  app.get('/api/lead', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.json({ ok: true, service: 'lead' });
  });

  app.post('/api/lead', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'bad_request' });
        return;
      }

      if (typeof body.website === 'string' && body.website.trim().length > 0) {
        logEvent('lead.honeypot', {});
        res.json({ ok: true, saved: false, notified: false });
        return;
      }

      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
      const contact = typeof body.contact === 'string' ? body.contact.trim().slice(0, 120) : '';
      const need = typeof body.need === 'string' ? body.need.trim().slice(0, 600) : '';
      const packageName = typeof body.package === 'string' ? body.package.trim().slice(0, 60) : '';
      const lang: 'en' | 'bn' = body.lang === 'bn' ? 'bn' : 'en';
      const firestoreSaved = body.firestoreSaved === true;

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

      const ipKey = `lead:${fingerprintIp(getClientIp(req))}`;
      const limit = leadLimiter.check(ipKey);
      if (!limit.allowed) {
        logEvent('lead.limited', { retryAfterSec: limit.retryAfterSec });
        res.setHeader('Retry-After', String(limit.retryAfterSec));
        res.status(429).json({
          ok: false,
          error: 'rate_limited',
          saved: firestoreSaved,
          notified: false,
          whatsapp,
        });
        return;
      }

      const notified = await sendResendLeadEmail({
        name,
        contact,
        need,
        packageName: packageName || undefined,
        lang,
      });

      const delivered = firestoreSaved || notified;
      logEvent('lead.result', { saved: firestoreSaved, notified, lang });

      // Never fake ok:true if neither Firestore persistence nor Resend email succeeded.
      res.status(delivered ? 200 : 503).json({
        ok: delivered,
        saved: firestoreSaved,
        notified,
        whatsapp,
      });
    } catch {
      logEvent('lead.crash', { status: 1 });
      res.status(503).json({
        ok: false,
        error: 'server_error',
        saved: false,
        notified: false,
        whatsapp: WHATSAPP,
      });
    }
  });

  const canonicalOrigin =
    process.env.APP_URL?.trim() && process.env.APP_URL !== 'MY_APP_URL'
      ? process.env.APP_URL.trim()
      : 'https://hopetheorylabs.vercel.app';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        if (req.originalUrl.startsWith('/api/')) {
          res.status(404).json({ error: 'not_found' });
          return;
        }
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
        const seo = resolveRouteSeo(req.originalUrl, canonicalOrigin);
        const withMeta = injectRouteSeo(rawHtml, seo);
        const transformed = await vite.transformIndexHtml(req.originalUrl, withMeta);
        res.status(seo.status).setHeader('Content-Type', 'text/html; charset=utf-8').end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        index: false,
        immutable: true,
        maxAge: '1y',
      }),
    );
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: '1h',
      }),
    );
    app.get('*', (req, res) => {
      if (req.originalUrl.startsWith('/api/')) {
        res.status(404).json({ error: 'not_found' });
        return;
      }
      const seo = resolveRouteSeo(req.originalUrl, canonicalOrigin);
      const html = injectRouteSeo(distHtml, seo);
      res
        .status(seo.status)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .setHeader('Cache-Control', 'no-cache')
        .send(html);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hope Theory Labs server running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
