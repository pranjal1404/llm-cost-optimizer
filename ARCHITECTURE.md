# Architecture

## System Diagram

```mermaid
flowchart LR
  User["Visitor (Browser)"] --> Landing["/ (Landing + Sample Audit)"]
  Landing --> Analyze["/analyze (Form + localStorage)"]
  Analyze -->|POST /api/intake| IntakeAPI["Intake Route (Rate limit + $5/day cap)"]
  IntakeAPI -->|15s timeout| Gemini["Gemini 3.5 Flash-Lite"]
  Gemini --> Validator["intakeValidator.ts (Zod + catalog rules)"]
  Validator -->|Editable fields + inferredFields| Analyze
  Analyze --> Results["/analyze/result (Deterministic Engine)"]
  Results --> CostEngine["costEngine.ts + modelSuitability.ts + pricing.ts"]
  Results -->|POST /api/reports| ReportsAPI["Reports API"]
  ReportsAPI --> Mongo[("MongoDB: reports & leads collections")]
  Results -->|POST /api/send-report| EmailAPI["Lead + Email API (Rate limit)"]
  EmailAPI --> Mongo
  EmailAPI --> Resend["Resend Transactional Email"]
  ShareUser["Shared Link Visitor"] -->|GET /shared/:token| ShareSSR["Server Component + generateMetadata"]
  ShareSSR --> Mongo
  ShareSSR --> OG["opengraph-image.tsx (Dynamic PNG card)"]
```

## Data Flow: Plain-English Input to Final Report

1. **Optional AI intake**: The user describes their stack in plain English on `/analyze`. `POST /api/intake` checks the per-IP rate limit (10 req / 10 min), input length (10–4,000 chars), and reserves estimated spend against the hard **$5.00/day** budget before calling Gemini with a 15-second timeout.
2. **Validation & human review**: `validateIntakeOutput()` strips accidental Markdown fences, parses JSON, validates against `workloadSchema` (Zod), confirms the provider/model pair exists in `src/lib/pricing.ts`, and checks feature flags. The form highlights every entry in `inferredFields` so the user edits values **before** any math runs. If Gemini fails, times out, or hits the cap, the UI displays a clear banner and falls back seamlessly to the manual form.
3. **Persistence before login**: Every edit on `/analyze` autosaves to `localStorage` so reloads never wipe inputs.
4. **Deterministic cost engine**: `/analyze/result` runs `calculateCost()`, `calculateLeverBreakdown()`, and `getRecommendations()` in pure TypeScript. Levers execute strictly in order:
   1. **Model downgrade** (list price vs. cheapest eligible model meeting task + quality tier)
   2. **Prompt caching** (applied on the *target* model only, never on a replaced model)
   3. **Batch pricing** (applied on remaining traffic eligible for 24-hour latency)
   4. **Easy-tier routing** (splits easy traffic to the cheapest `Basic` model only if cheaper than the target)
   5. **Meterline committed capacity** (flat 20% off remaining spend, displayed as an optional add-on)
5. **Lead capture & public sharing**: Saving calls `POST /api/reports` (stores workloads, lever breakdown, and SHA-256 hash of a 32-byte share token). Submitting email/company/role/spend band calls `POST /api/send-report` (rate-limited at 5 req / 10 min per IP), writes PII strictly to the separate `leads` collection, and emails a link back to `/shared/[token]`.
6. **Public OG loop**: `/shared/[token]` is a Server Component that projects only non-PII fields (`workloads`, `totals`, `createdAt`) and pairs with `opengraph-image.tsx` (`next/og`) to render a dynamic PNG card showing annual savings and reduction percentage for Twitter/X, Slack, and LinkedIn previews.

## Why This Stack

- **Next.js 16 (App Router) + TypeScript**: Co-locates interactive calculator UI, server-side API routes (keeping `GEMINI_API_KEY`, `MONGODB_URI`, and `RESEND_API_KEY` off the client), SSR `generateMetadata` for rich link previews, and dynamic `ImageResponse` OG cards in a single deployable repository.
- **Tailwind CSS v4**: Fast, zero-runtime utility styling with CSS custom properties for warm-paper light/dark themes and zero bloated UI kit payloads (helps mobile Lighthouse).
- **Zod + Vitest**: Single source of truth for LLM output validation and fast (< 3s) deterministic unit tests.
- **MongoDB + Resend**: Simple document storage for nested workload lines (with separate `leads` collection for PII isolation) and low-friction transactional email delivery on a free tier.
- **Recharts**: Accessible, responsive horizontal bar chart for lever attribution with a semantic `<dl>` fallback underneath.

## Abuse Protection, Cost Bounds & Latency Controls

All protection runs **server-side** before calling Gemini, MongoDB writes, or Resend. Only plain-English intake uses an LLM (`gemini-3.5-flash-lite`); cost calculation and recommendations run deterministically at **$0 per run**.

| Surface | Control | Configured Limit | Why This Choice | What Happens When Hit |
| :--- | :--- | :--- | :--- | :--- |
| **`POST /api/intake`** *(LLM)* | Per-IP rate limit | **10 requests / 10 min** | Generous for real users refining a description 2–3 times; stops automated scraping/loops. | Returns `HTTP 429` with `Retry-After` header and `fallbackToManual: true`. UI shows an amber warning; user fills the manual form normally. |
| **`POST /api/intake`** *(LLM)* | Max input & output length | **10–4,000 chars** input; **`maxOutputTokens: 2048`** | Covers even detailed 5–10 line descriptions while capping worst-case token cost per call to `< $0.01`. | Input outside range returns `HTTP 400` with validation error; UI enforces `maxLength={4000}` with live counter. |
| **`POST /api/intake`** *(LLM)* | Hard daily spend cap | **$5.00 / UTC day** (`$0.01` reserved per call ≈ 500 calls/day max) | Conservative reservation is taken *before* calling Gemini so concurrent bursts cannot overshoot $5/day even if actual usage is cheaper. | `reserveDailyLlmBudget()` returns `allowed: false`; route skips Gemini completely and returns `HTTP 429` with `fallbackToManual: true`. Plain-English intake stays paused until `00:00 UTC` while the manual calculator keeps working 100%. |
| **`POST /api/intake`** *(LLM)* | Hard request timeout | **15 seconds** (`Promise.race`) | Prevents hung provider calls from tying up serverless execution time or leaving the UI spinning. | Returns `HTTP 504` with `fallbackToManual: true` and falls back to the manual form. |
| **`POST /api/send-report`** *(Lead form)* | Per-IP rate limit | **5 submissions / 10 min** | Prevents email-bombing a victim's inbox and protects Resend free-tier quota. | Returns `HTTP 429` with `Retry-After` header; UI displays an inline error without calling Resend or inserting into `leads`. |
| **`POST /api/send-report`** *(Lead form)* | Max input lengths (`leadSchema`) | `email` ≤ **254** (RFC 5321), `company` ≤ **120**, `role` ≤ **80**, `monthlySpendBand` strict enum | Stops oversized DB writes, prompt/header abuse, and arbitrary enum values. | Returns `HTTP 400` with the first validation message before touching MongoDB or Resend. |
| **`POST /api/send-report`** *(Lead form)* | Share URL & HTML escaping | Exact same-origin `/shared/<64-hex>` + `escapeHtml()` | Prevents phishing links and XSS inside transactional email HTML. | Invalid URLs are dropped cleanly (`""`); all user fields are HTML-entity escaped. |
| **`POST /api/reports`** & **`/share`** | Rate limit + allow-list sanitizer | **20 saves / 10 min**; **10 share rotations / 10 min**; max 20 workloads; `sanitizeWorkloadInput()` | Blocks DB flooding and mass-assignment/PII smuggling into public reports. | Returns `HTTP 429` or `HTTP 400`; unexpected keys (e.g., `email`, `company`) are stripped before saving. |

**Defense in depth (provider level):** Because the in-memory limiter resets across serverless cold starts, the app-level `$5.00/day` guard should be paired with a **hard monthly/daily budget alert & spending limit on the Gemini API key in Google Cloud / AI Studio** so billing cannot exceed the cap even across parallel instances.

**When the daily LLM cap resets:** The UTC date key in `src/lib/rateLimit.ts` rolls over automatically at `00:00 UTC` (setting `reservedUsd = 0`, `calls = 0`). Zero manual intervention is required, and non-AI features (manual input, cost engine, results chart, saving, sharing, PDF, email) never go down.

## What I'd Change to Handle 10,000 Reports / Day

1. **Shared rate-limit & spend-cap store**: Replace the in-memory `Map` in `src/lib/rateLimit.ts` with **Upstash Redis** (atomic `INCR` + TTL) so limits and the $5/day cap stay consistent across serverless instances and cold starts.
2. **Database indexes & pooling**: Add a unique index on `reports.shareTokenHash`, compound index on `reports(browserId, createdAt desc)`, and a TTL index for anonymous reports older than 180 days.
3. **Cache pricing & OG images**: Add `Cache-Control: public, s-maxage=86400, stale-while-revalidate` on `/shared/[token]/opengraph-image` and pre-render static pricing JSON at build time.
4. **Async email queue**: Push `send-report` emails to a background queue (e.g., Resend batching / QStash / Inngest) with retries so slow email APIs don't block lead confirmation responses.
5. **Automated pricing sync & alerts**: Schedule a daily cron to verify provider pricing pages, flag diffs via PR, and trigger price-drop alert emails to opted-in `leads` (`alertOptIn: true`).
