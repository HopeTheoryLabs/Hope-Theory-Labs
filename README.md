# Hope Theory Labs Website (`hopetheorylabs-site`)

Production web application for **Hope Theory Labs** — a forward-deployed AI and software engineering studio based in Dhaka, Bangladesh (`https://hopetheorylabs.vercel.app`).

Built with **Vite 8**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Motion**, **Three.js**, **Express**, and **Firebase Firestore / Google Auth** with full English and Bangla (`EN / বাংলা`) localization.

## Key Capabilities

- **Multi-route architecture** (`/`, `/approach`, `/services`, `/work`, `/work/:slug`, `/pricing`, `/blog`, `/about`, `/contact`, and `/404`) with static pre-rendered per-route SEO metadata and JSON-LD.
- **Full EN / বাংলা parity** across all pages, metadata, and interactive tools.
- **Interactive tools**: AI Workflow Sandbox, Dhaka AI ROI Calculator, Interactive Project Scope & Timeline Builder, 50/25/25 Website Package Estimator, Global BDT / USD Currency Toggle, Contact Brief Context Continuity, Rollers Republic phone cart demo, Shonchoy Bangla retail ledger demo, Architecture Diagrams & Lightbox, Command Palette (`⌘K`), optional Web Audio tactile feedback, and Bilingual FAQ.
- **Studio Journal & Client Leads**: Firebase Firestore persistence with hardened `firestore.rules`, Google Auth studio admin controls, newsletter signups, and optional Resend email alerts.
- **AI Studio Assistant**: Server-side `/api/chat` with Groq primary + Gemini failover (12s upstream timeout), grounded FAQ fallback, identity/pricing guards, and optional Cal.com booking link.

## Requirements

- **Node.js** `>= 22` and **npm** `>= 10`
- Optional: **Java (JDK 11+)** and **Firebase CLI** to run local Firestore security rules unit tests against the Firestore emulator.

## Quick Start

```bash
npm ci
cp .env.example .env
npm run dev
```

The development server runs at `http://localhost:3000`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Express + Vite middleware dev server on port `3000` |
| `npm run build` | Build production client bundle and pre-render per-route SEO HTML |
| `npm start` | Serve built production bundle via Express (`NODE_ENV=production`) |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across TypeScript, React, and Firestore rules |
| `npm run lint:rules` | Lint `firestore.rules` with `@firebase/eslint-plugin-security-rules` |
| `npm test` | Run deterministic unit tests (`node:test` via `tsx`) |
| `npm run test:invariants` | Verify assistant pricing catalog, WhatsApp links, design tokens, and SEO route parity |
| `npm run test:rules` | Run Firestore security rules unit tests (requires Firestore emulator) |
| `npm run test:e2e` | Run Playwright end-to-end and axe-core accessibility tests |

## Environment Variables

See `.env.example` for all supported variables:

- `GEMINI_API_KEY`: Server-side Gemini API key (failover for `/api/chat`).
- `GROQ_API_KEY`: Optional Groq API key (primary provider for `/api/chat`).
- `RESEND_API_KEY`: Optional Resend API key for lead notification emails from `/api/lead`.
- `RESEND_FROM_EMAIL`: Verified sender address for Resend alerts.
- `LEAD_NOTIFY_EMAIL`: Destination inbox for lead notifications (defaults to `hopetheorylabs@gmail.com`).
- `VITE_CALCOM_URL`: Optional Cal.com booking URL shown in the assistant drawer.
- `APP_URL`: Canonical public origin (defaults to `https://hopetheorylabs.vercel.app`).
- `TRUST_PROXY`: Optional Express `trust proxy` hop count (defaults to `1`).
- `ALLOW_IFRAME_EMBED`: Set to `true` only when embedding inside a trusted preview iframe (production defaults to `frame-ancestors 'none'` and `X-Frame-Options: DENY`).
- `PORT`: Server port for Express deployments (defaults to `3000`).

> **Note on Rate Limiting**: Both `/api/chat` and `/api/lead` enforce sliding-window rate limits using an in-memory store keyed on the hashed client IP (`req.ip`). On multi-instance or serverless deployments (such as Vercel Functions or multi-replica Cloud Run), limits apply per warm instance; pair with edge/KV rate limiting (e.g., Upstash Redis or Vercel WAF) if strict global enforcement is required.

## Deployment

### Vercel (Primary Target — `hopetheorylabs.vercel.app`)

This repository includes `vercel.json` and serverless functions under `api/chat.ts` and `api/lead.ts` sharing the exact backend handlers used by `server.ts`.

1. Connect the repository in Vercel with Framework Preset **Vite** (`npm run build`, output directory `dist`).
2. Configure server environment variables (`GROQ_API_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `LEAD_NOTIFY_EMAIL`, `APP_URL`, and optional `VITE_CALCOM_URL`) in Vercel Project Settings.
3. Deploy — static pre-rendered routes (`dist/<route>/index.html`), SPA fallback rewrites, security headers, and `/api/*` functions are configured automatically via `vercel.json`.

### Node / Express Server

```bash
npm ci
npm run build
NODE_ENV=production npm start
```
