import type { ApiHandlerResult } from './handlers.js';
import { buildSecurityHeaders } from '../../utils/serverHelpers.js';

export const MAX_VERCEL_BODY_BYTES = 512 * 1024;

export interface VercelLikeRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string | null } | null;
}

export interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

export function getVercelClientIp(req: VercelLikeRequest): string {
  const vercelForwarded = req.headers['x-vercel-forwarded-for'];
  const vercelVal = Array.isArray(vercelForwarded) ? vercelForwarded[0] : vercelForwarded;
  if (typeof vercelVal === 'string' && vercelVal.trim()) {
    const parts = vercelVal
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  const realIp = req.headers['x-real-ip'];
  const realVal = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof realVal === 'string' && realVal.trim()) return realVal.trim();
  return req.socket?.remoteAddress || 'unknown';
}

type ParsedBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; status: 400 | 413; error: 'invalid_json' | 'payload_too_large' };

export function parseVercelJsonBody(
  raw: unknown,
  maxBytes = MAX_VERCEL_BODY_BYTES,
): ParsedBodyResult {
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw, 'utf8') > maxBytes) {
      return { ok: false, status: 413, error: 'payload_too_large' };
    }
    try {
      return { ok: true, value: JSON.parse(raw) };
    } catch {
      return { ok: false, status: 400, error: 'invalid_json' };
    }
  }
  if (raw && typeof raw === 'object') {
    try {
      if (Buffer.byteLength(JSON.stringify(raw), 'utf8') > maxBytes) {
        return { ok: false, status: 413, error: 'payload_too_large' };
      }
    } catch {
      return { ok: false, status: 400, error: 'invalid_json' };
    }
  }
  return { ok: true, value: raw };
}

export function createVercelPostHandler(options: {
  service: string;
  healthPayload?: Record<string, unknown>;
  handlePost: (params: { body: unknown; clientIp: string }) => Promise<ApiHandlerResult>;
}) {
  const securityHeaders = buildSecurityHeaders(true, { selfHostedFonts: true });

  return async function handler(
    req: VercelLikeRequest,
    res: VercelLikeResponse,
  ): Promise<void> {
    for (const [key, value] of Object.entries(securityHeaders)) {
      res.setHeader(key, value);
    }
    res.setHeader('Cache-Control', 'no-store, max-age=0');

    if (req.method === 'GET') {
      res.status(200).json({
        ok: true,
        service: options.service,
        ...(options.healthPayload ?? {}),
      });
      return;
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      res.status(405).json({ error: 'method_not_allowed' });
      return;
    }

    const parsed = parseVercelJsonBody(req.body);
    if (!parsed.ok) {
      res.status(parsed.status).json({ error: parsed.error });
      return;
    }

    const result = await options.handlePost({
      body: parsed.value,
      clientIp: getVercelClientIp(req),
    });

    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    res.status(result.status).json(result.body);
  };
}
