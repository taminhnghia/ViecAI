# ViecAI V3.2 — Production, Deployment & Commercial Guide

## 1. Environment Variables Guide

Configure these in **Vercel → Project Settings → Environment Variables** (never commit secrets or prefix private keys with `VITE_`):

| Variable | Scope | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server | Google AI Studio API key (free tier supported). |
| `GEMINI_MODEL` | Server | Optional primary model (default: `gemini-3.5-flash-lite`). |
| `FIREBASE_PROJECT_ID` | Server | Firebase project ID for RS256 ID token verification (`aqueous-zephyr-v4cnq`). |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Server | Optional full service account JSON for server-side Firestore writes from webhooks. |
| `REQUIRE_AUTH_AI_API` | Server | Set `true` in strict Production to block unauthenticated `/api/ai/*` calls. |
| `AI_DAILY_QUOTA_FREE` / `PRO` / `ENTERPRISE` | Server | Daily AI request caps per actor (`25` / `250` / `2000`). |
| `RATE_LIMIT_PER_MIN_IP` | Server | Sliding-window IP rate limit per minute (default: `60`). |
| `PAYOS_CLIENT_ID` | Server | PayOS merchant Client ID. |
| `PAYOS_API_KEY` | Server | PayOS merchant API Key. |
| `PAYOS_CHECKSUM_KEY` | Server | PayOS HMAC-SHA256 webhook & request checksum key. |
| `PAYOS_RETURN_URL` / `PAYOS_CANCEL_URL` | Server | Redirect URLs after PayOS checkout (`https://viecai.asia/?payment=...`). |
| `ALLOWED_ORIGIN` | Server | Comma-separated CORS allowlist (`https://viecai.asia,https://www.viecai.asia`). |
| `TELEGRAM_BOT_TOKEN` | Server | Optional bot token for Telegram alerts. |
| `ZALO_OA_WEBHOOK_URL` | Server | Optional public HTTPS webhook for Zalo OA. |
| `VITE_APP_ENV` | Client | `production`, `staging`, or `demo`. |
| `VITE_API_BASE_URL` | Client | Leave empty when hosted together on Vercel; set only if backend is on another domain. |

## 2. Firebase Configuration & Security Rules
- Client config lives in `firebase-applet-config.json` (`projectId: aqueous-zephyr-v4cnq`, database: `ai-studio-a37b15d0-4e4a-490a-8563-e3797ece0a39`).
- Deploy the updated `firestore.rules` via Firebase Console or CLI (`firebase deploy --only firestore:rules`).
- Verified P0 rule hardening:
  - Clients can no longer self-upgrade `plan`, `packageId`, `maxJobSlots`, or `packageExpiresAtMs`.
  - Clients can only create `/payments` documents with `status == 'pending'`.
  - Clients cannot escalate `subRole` to `moderator`, `administrator`, or `super_administrator`.
  - New collections added: `auditLogs` (Admin immutable), `jobReports`, and `accountDeletionRequests`.

## 3. PayOS Configuration Guide
1. Register a merchant account at PayOS and create a payment channel.
2. Add `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, and `PAYOS_CHECKSUM_KEY` to Vercel Environment Variables.
3. Point the PayOS Webhook URL to: `https://viecai.asia/api/payments/payos/webhook`.
4. All orders start as `pending` with server-authoritative pricing (`SERVER_PACKAGE_CATALOG`).
5. Webhook verifies HMAC-SHA256 signature with `crypto.timingSafeEqual`, checks order amount, and skips duplicate deliveries idempotently.

## 4. Vercel Deployment Guide
- Push `main` to GitHub (`https://github.com/taminhnghia/ViecAI.git`).
- Vercel builds `dist/` via `vite build` and deploys `api/index.ts` (self-contained, zero relative imports, `maxDuration: 60`).
- Verify live deployment at:
  - `https://viecai.asia/api/health` (`ok: true`, `version: "3.2.0"`, `geminiConfigured: true`).
  - `https://viecai.asia/robots.txt` and `https://viecai.asia/sitemap.xml`.

## 5. Production Readiness Checklist (Honest Status)
- [x] Firebase RS256 ID Token verification on server
- [x] Rate limiting & daily/monthly AI quota tracking
- [x] Free-tier Gemini model fallback (`gemini-3.5-flash-lite` → `gemini-helium` → `gemini-4-hydrogen`)
- [x] PayOS server order creation + HMAC-SHA256 webhook verification + idempotency
- [x] Hardened `firestore.rules` (blocks self-upgrade & fake paid status)
- [x] 14-role RBAC definitions + privacy controls (export JSON + deletion request)
- [x] Dynamic `schema.org/JobPosting` JSON-LD + `robots.txt` + `sitemap.xml`
- [x] Automated unit/security test suite (`tests/v32.test.ts`) + GitHub Actions CI
- [ ] **Pending external config:** Add real `PAYOS_*` keys & configure PayOS webhook URL for live bank QR settlement.
- [ ] **Pending external config:** Add `FIREBASE_SERVICE_ACCOUNT_JSON` so PayOS webhooks persist `paid` status and package activation directly into Firestore across serverless cold starts.
- [ ] **Pending external config:** Switch in-memory rate-limit/audit/order buffers to Redis/Firestore when scaling to multiple serverless instances.
- [ ] **Pending infra:** Full SSR/prerendering for individual `/jobs/:slug` pages if scaling organic SEO beyond SPA JSON-LD.

## 6. Roadmap V4.0
- Persistent Redis (Upstash) rate-limiting & distributed quota store.
- Full Firebase Admin SDK transactional settlement inside PayOS webhook (auto-activate plan + VAT e-invoice PDF).
- Next.js / Edge prerendered public job detail pages for 100% crawler coverage.
- Gradual decomposition of `App.tsx`, `EmployerPortalView.tsx`, and `AdminCMSView.tsx` into feature modules (`src/features/*`).
- Live OAuth/API connectors for NEXO ERP, VinaOffice, Học Hành, BizBox, Vista24, and SOCIVI once partner APIs are open.
- Playwright E2E test matrix & automated Firestore Emulator rules tests in CI.
