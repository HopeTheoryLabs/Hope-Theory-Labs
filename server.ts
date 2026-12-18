import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { handleChatPost, handleLeadPost } from './src/lib/api/handlers.js';
import {
  buildSecurityHeaders,
  extractTrustedClientIp,
  injectRouteSeo,
  parseTrustProxySetting,
  resolveRouteSeo,
} from './src/utils/serverHelpers.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const allowIframeEmbed = process.env.ALLOW_IFRAME_EMBED === 'true';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  // Trust only the configured proxy hop count (defaults to 1) so req.ip
  // derives from the rightmost trusted proxy hop rather than client-spoofable
  // leftmost X-Forwarded-For entries.
  app.set('trust proxy', parseTrustProxySetting(process.env.TRUST_PROXY));
  app.use(express.json({ limit: '512kb' }));

  const securityHeaders = buildSecurityHeaders(isProduction, {
    allowIframeEmbed,
    selfHostedFonts: true,
  });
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
      if (
        err &&
        typeof err === 'object' &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.parse.failed'
      ) {
        res.status(400).json({ error: 'invalid_json' });
        return;
      }
      if (
        err &&
        typeof err === 'object' &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.too.large'
      ) {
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
    const result = await handleChatPost({
      body: req.body,
      clientIp: extractTrustedClientIp(req),
    });
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    res.status(result.status).json(result.body);
  });

  app.get('/api/lead', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.json({ ok: true, service: 'lead', mode: 'email_only' });
  });

  app.post('/api/lead', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    const result = await handleLeadPost({
      body: req.body,
      clientIp: extractTrustedClientIp(req),
    });
    if (result.headers) {
      for (const [key, value] of Object.entries(result.headers)) {
        res.setHeader(key, value);
      }
    }
    res.status(result.status).json(result.body);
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
        res
          .status(seo.status)
          .setHeader('Content-Type', 'text/html; charset=utf-8')
          .end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const distIndexPath = path.join(distPath, 'index.html');
    if (!fs.existsSync(distIndexPath)) {
      throw new Error(`Missing production build at ${distIndexPath}. Run "npm run build" first.`);
    }
    const distHtml = fs.readFileSync(distIndexPath, 'utf8');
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

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    server.closeIdleConnections?.();
    const forceTimer = setTimeout(() => {
      process.exit(1);
    }, 10_000);
    forceTimer.unref();
    server.close(() => {
      clearTimeout(forceTimer);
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
