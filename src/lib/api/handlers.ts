import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { en } from '../../content/en';
import {
  buildSystemPrompt,
  DISCOUNT_REPLY,
  DISCOUNT_REPLY_BN,
  HANDOFF_REPLY,
  HANDOFF_REPLY_BN,
  hasBangla,
  hasForbiddenAssistantOutput,
  IDENTITY_REPLY,
  IDENTITY_REPLY_BN,
  INTERNAL_TOOL_REPLY,
  INTERNAL_TOOL_REPLY_BN,
  isIdentityQuestion,
  matchFaq,
  WHATSAPP,
} from '../assistant/kb';
import { createRateLimiter, fingerprintIp } from '../../utils/serverHelpers';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d][\d\s()-]{6,19}$/;

const WINDOW_MS = 10 * 60 * 1000;

/**
 * In-memory sliding-window rate limiters shared by Express (`server.ts`) and
 * Vercel Functions (`api/*.ts`). Because state lives in process memory, limits
 * apply per warm instance on serverless or multi-replica hosts.
 */
export const chatLimiter = createRateLimiter(20, WINDOW_MS);
export const leadLimiter = createRateLimiter(5, WINDOW_MS);

export interface ApiHandlerResult {
  status: number;
  headers?: Record<string, string>;
  body: Record<string, unknown>;
}

function logEvent(event: string, fields: Record<string, string | number | boolean | null>): void {
  try {
    console.log(JSON.stringify({ event, ...fields }));
  } catch {
    /* ignore */
  }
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
  const key = process.env.ENABLE_REMOTE_AI === 'true' && process.env.GROQ_API_KEY?.trim();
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

const GEMINI_TIMEOUT_MS = 12_000;

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('upstream_timeout')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

async function askGemini(
  turns: Array<{ role: 'user' | 'assistant'; content: string }>,
  system: string,
): Promise<string | null> {
  const apiKey = process.env.ENABLE_REMOTE_AI === 'true' && process.env.GEMINI_API_KEY?.trim();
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
    const response = await withTimeout(
      chat.sendMessage({ message: latest.slice(0, 1000) }),
      GEMINI_TIMEOUT_MS,
    );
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
}): Promise<'sent' | 'not_configured' | 'failed'> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.LEAD_NOTIFY_EMAIL?.trim() || en.contact.email;
  const from = process.env.RESEND_FROM_EMAIL?.trim() || 'Hope Theory Labs <onboarding@resend.dev>';
  if (!apiKey || !to) return 'not_configured';

  const lines = [
    `Name: ${lead.name}`,
    `Contact: ${lead.contact}`,
    `Needs: ${lead.need}`,
  ];
  if (lead.packageName) lines.push(`Interested in: ${lead.packageName}`);
  lines.push(`Language: ${lead.lang}`);
  lines.push('', 'Submitted via Hope Theory Labs website.');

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
      return 'failed';
    }
    return 'sent';
  } catch {
    logEvent('lead.resend_error', { status: 0 });
    return 'failed';
  }
}

export async function handleChatPost(params: {
  body: unknown;
  clientIp: string;
}): Promise<ApiHandlerResult> {
  try {
    const ipKey = `chat:${fingerprintIp(params.clientIp)}`;
    const limit = chatLimiter.check(ipKey);
    if (!limit.allowed) {
      logEvent('chat.limited', { retryAfterSec: limit.retryAfterSec });
      return {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
        body: { error: 'rate_limited', message: en.assistant.rateLimited },
      };
    }

    const body = params.body as {
      messages?: Array<{ role?: unknown; content?: unknown }>;
      message?: unknown;
    } | null;

    const turns: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    if (Array.isArray(body?.messages)) {
      for (const item of body.messages.slice(-12)) {
        if (!item || typeof item !== 'object') continue;
        const role = item.role;
        const content = typeof item.content === 'string' ? item.content.trim() : '';
        if ((role === 'user' || role === 'assistant') && content) {
          if (role === 'user' && content.length > 1000) {
            return {
              status: 400,
              body: { error: 'too_long', message: en.assistant.tooLong },
            };
          }
          turns.push({ role, content });
        }
      }
    } else if (typeof body?.message === 'string' && body.message.trim()) {
      if (body.message.trim().length > 1000) {
        return {
          status: 400,
          body: { error: 'too_long', message: en.assistant.tooLong },
        };
      }
      turns.push({ role: 'user', content: body.message.trim() });
    }

    const last = turns[turns.length - 1];
    if (!last || last.role !== 'user') {
      return { status: 400, body: { error: 'bad_request' } };
    }

    const lang = hasBangla(last.content) ? 'bn' : 'en';

    if (isIdentityQuestion(last.content)) {
      logEvent('chat.identity_guard', { lang });
      return {
        status: 200,
        body: {
          reply: lang === 'bn' ? IDENTITY_REPLY_BN : IDENTITY_REPLY,
          source: 'policy:identity',
          lang,
        },
      };
    }

    const policyMatch = matchFaq(last.content);
    if (policyMatch.id === 'discount' || policyMatch.id === 'internal') {
      logEvent(`chat.${policyMatch.id}_guard`, { lang });
      return {
        status: 200,
        body: {
          reply: policyMatch.reply,
          source: `policy:${policyMatch.id}`,
          lang,
        },
      };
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

    const blockedReason = hasForbiddenAssistantOutput(reply);
    if (blockedReason) {
      logEvent('chat.output_guard', { source, reason: blockedReason });
      if (blockedReason === 'discount') {
        reply = lang === 'bn' ? DISCOUNT_REPLY_BN : DISCOUNT_REPLY;
      } else if (blockedReason === 'internal') {
        reply = lang === 'bn' ? INTERNAL_TOOL_REPLY_BN : INTERNAL_TOOL_REPLY;
      } else {
        reply = lang === 'bn' ? HANDOFF_REPLY_BN : HANDOFF_REPLY;
      }
      source = `guard:${blockedReason}`;
    }

    const clean = sanitizeReply(reply) || (lang === 'bn' ? HANDOFF_REPLY_BN : HANDOFF_REPLY);
    logEvent('chat.ok', { source, lang, turns: turns.length });
    return { status: 200, body: { reply: clean, source, lang } };
  } catch {
    logEvent('chat.crash', { status: 1 });
    return { status: 200, body: { reply: HANDOFF_REPLY, source: 'handoff', lang: 'en' } };
  }
}

/**
 * Email-only server lead notification handler.
 * Intentionally ignores any client-claimed `firestoreSaved` flag so the server
 * never falsely reports database persistence on behalf of the client.
 */
export async function handleLeadPost(params: {
  body: unknown;
  clientIp: string;
}): Promise<ApiHandlerResult> {
  try {
    const body = params.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      return { status: 400, body: { error: 'bad_request' } };
    }

    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      logEvent('lead.honeypot', {});
      return {
        status: 200,
        body: { ok: true, mode: 'email_only', notified: false },
      };
    }

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const contact = typeof body.contact === 'string' ? body.contact.trim().slice(0, 120) : '';
    const need = typeof body.need === 'string' ? body.need.trim().slice(0, 600) : '';
    const packageName = typeof body.package === 'string' ? body.package.trim().slice(0, 60) : '';
    const lang: 'en' | 'bn' = body.lang === 'bn' ? 'bn' : 'en';

    if (!name || !contact || !need) {
      return {
        status: 400,
        body: { error: 'missing_fields', message: en.assistant.enquiry.required },
      };
    }

    if (!EMAIL_RE.test(contact) && !PHONE_RE.test(contact)) {
      return {
        status: 400,
        body: { error: 'bad_contact', message: en.assistant.enquiry.required },
      };
    }

    const message = `Hi Hope Theory Labs, I'm ${name}. ${need} Contact: ${contact}`;
    const whatsapp = `${WHATSAPP}?text=${encodeURIComponent(message)}`;

    const ipKey = `lead:${fingerprintIp(params.clientIp)}`;
    const limit = leadLimiter.check(ipKey);
    if (!limit.allowed) {
      logEvent('lead.limited', { retryAfterSec: limit.retryAfterSec });
      return {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
        body: {
          ok: false,
          mode: 'email_only',
          error: 'rate_limited',
          notified: false,
          whatsapp,
        },
      };
    }

    const emailStatus = await sendResendLeadEmail({
      name,
      contact,
      need,
      packageName: packageName || undefined,
      lang,
    });

    const notified = emailStatus === 'sent';
    logEvent('lead.result', { mode: 'email_only', notified, emailStatus, lang });

    if (!notified) {
      return {
        status: 503,
        body: {
          ok: false,
          mode: 'email_only',
          error: emailStatus === 'not_configured' ? 'email_not_configured' : 'email_delivery_failed',
          notified: false,
          whatsapp,
        },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        mode: 'email_only',
        notified: true,
        whatsapp,
      },
    };
  } catch {
    logEvent('lead.crash', { status: 1 });
    return {
      status: 503,
      body: {
        ok: false,
        mode: 'email_only',
        error: 'server_error',
        notified: false,
        whatsapp: WHATSAPP,
      },
    };
  }
}
