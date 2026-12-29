# Hope Theory Labs website

Review candidate for the company site at [HopeTheoryLabs/Hope-Theory-Labs](https://github.com/HopeTheoryLabs/Hope-Theory-Labs). The [current website](https://hopetheorylabs.vercel.app) has a separate production source. This repository does not establish which build is serving that address.

The public experience introduces the Dhaka AI studio, demonstrates a retail order check with synthetic records and invites a 15-minute conversation. The English and Bangla interface includes a five-note English journal. Cloud services are optional for local evaluation.

## Run locally

Use Node 24, npm 11 and a POSIX shell. Install the full dependency set for the build and Node server. The server uses the TypeScript loader from devDependencies.

```sh
npm ci
npm run dev
```

Open [localhost](http://localhost:3000). Leave all settings empty for testing. The assistant falls back to reviewed answers. The journal uses bundled content. Studio sign-in, newsletter and Firestore are unavailable. Without delivery services a brief can be opened manually in WhatsApp. Only use sample data.

## Verify a production build

```sh
npm run verify
npm audit --omit=dev
npx playwright install chromium
NODE_ENV=production PORT=3000 npm start
```

In a second shell, with the local server running, run the following checks. Rules tests use a local emulator, Java 25 and a pinned Firebase CLI. The first run needs access to download tools. Never point tests at a live project.

```sh
BASE_URL=http://127.0.0.1:3000 npm run test:e2e
npm run test:rules
```

Use a clean environment for tests. Leave email, cloud and AI providers disabled. Static Vite preview alone cannot serve the API. See [release checks](docs/RELEASE.md) for manual sign-off, production configuration and rollback.

## Find the right code

| Concern | Starting point |
| --- | --- |
| Routing, public sections and language | src/App.tsx, src/content, src/components/LanguageProvider.tsx |
| Retail sample and labels | src/components/RetailOrder.tsx, src/components/ShonchoyMiniDemo.tsx |
| Website prices and staged amounts | src/content/en.ts, src/content/bn.ts, src/utils/siteLogic.ts |
| Contact and assistant | src/utils/deliverLead.ts, src/lib/assistant/kb.ts, src/lib/api/handlers.ts |
| Node and Vercel entry points | server.ts, api/chat.ts, api/lead.ts, vercel.json |
| Metadata, sitemap and script-free summaries | scripts/prerender-seo.ts, src/utils/serverHelpers.ts, public/sitemap.xml |
| Optional cloud data | src/lib/cloudSettings.ts, src/lib/firestoreStore.ts, firestore.rules, firestore.indexes.json |
| Build and review | .github/workflows/ci.yml, tests, src/utils/*.test.ts |

Read the [claims register](docs/CLAIMS.md), [contribution guide](CONTRIBUTING.md) and [privacy notes](SECURITY.md) before changing content or data handling.
