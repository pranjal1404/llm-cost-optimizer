# Build Log

## Day 1 — 2026-12-15
**Hours worked:** 3.2
**Shipped today:** Bootstrapped the Next.js application with TypeScript and Tailwind CSS (`95c9d27`), established the project structure and core App Router pages, started the TokenTally UI, and began implementing workload input and initial cost analysis flows. (Evening session after 8 PM — 3h 14m.)
**Learned:** Using Next.js App Router keeps the interactive calculator UI, server-side API routes, and future SSR share pages inside one typed repository without exposing secrets to the browser.
**Stuck on:** Structuring the workload input schema so multi-line workloads and provider-specific pricing quirks stay easy to extend.
**Tomorrow:** Set up MongoDB Atlas persistence, backend route handlers, Gemini plain-English intake, and the first deterministic cost engine.

## Day 2 — 2026-12-16
**Hours worked:** 5.5
**Shipped today:** Integrated MongoDB Atlas for persistent report storage, configured database connectivity and `.env.local` environment variables, built Next.js backend route handlers, began integrating Gemini for plain-English workload intake, and implemented the initial deterministic cost calculation engine. (Morning session 12:00 AM–4:00 AM and evening session 10:30 PM–12:00 AM — 5h 30m.)
**Learned:** Keeping cost calculations purely deterministic while limiting Gemini strictly to parsing plain English makes the engine easier to test and avoids hallucinated prices.
**Stuck on:** Handling edge cases in Gemini JSON output and reconciling MongoDB Atlas connection reuse across Next.js dev reloads.
**Tomorrow:** Add full pricing definitions across six AI providers, including caching, batch, cache writes, cache storage, and peak-hour billing rules.

## Day 3 — 2026-12-17
**Hours worked:** 4
**Shipped today:** Added pricing definitions for six providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Together AI), implemented standard input/output token pricing, batch discounts, cached input, Anthropic cache writes (`5m`/`1h`), Gemini cache storage, DeepSeek peak-hour pricing, and automated testing CI setup (`02e5b78`, `1753c99`, `f4e6f2b`, `79c794e`, `a8b3609`). (Early morning session ending around 5:44 AM — 4h 00m.)
**Learned:** Provider billing rules differ sharply — hiding unsupported features per model prevents invalid cost calculations, and CI needs a fallback `MONGODB_URI` value to build without live secrets.
**Stuck on:** Making sure cache hit, cache write, and batch discounts never apply to models that don't actually support them.
**Tomorrow:** Improve saved report management, implement token-based public report sharing, tighten access checks, and refine the homepage UI.

## Day 4 — 2026-12-18
**Hours worked:** 5.4
**Shipped today:** Improved report management (saving/retrieving from MongoDB), implemented token-based public report sharing with SHA-256 token hashing, strengthened access validation and security checks, refined the homepage by removing unnecessary promotional elements, improved the analysis experience, and resolved a root layout TypeScript error (`14626ff`, `2b7f81f`). (Sessions 4:00–8:00 PM and 9:00–10:24 PM — 5h 24m.)
**Learned:** Hashing random 32-byte share tokens with SHA-256 before writing to MongoDB protects public links even if database records are inspected, and stripping PII via explicit projections keeps shared views clean.
**Stuck on:** Auditing every remaining MVP requirement from the brief — especially non-double-counted lever attribution, dynamic OG cards, abuse protection, and required Markdown docs.
**Tomorrow:** Close remaining MVP gaps, run full TypeScript/lint/test/build checks, verify GitHub Actions CI, and complete documentation and screenshots.

## Day 5 — 2026-12-19
**Hours worked:** 4
**Shipped today:** Closed remaining MVP and engineering gaps across 6 focused commits (`1ef4a5f`–`f9073b4`): expanded model catalog & sequential lever cost engine (downgrade → caching → batch → routing → Meterline 20%), hardened `/api/intake` (validation, `inferredFields`, 15s timeout, per-IP rate limits, `$5/day` spend cap), secured report/lead APIs (allow-list sanitizer, security headers, removed `/api/test-db`, separate `leads` collection), redesigned UI to editorial ledger style with dynamic OG cards and Recharts lever chart, restored `localStorage` reload persistence with a `Clear form` button, added 4 screenshots in `docs/screenshots/`, and grew the suite to 53 passing Vitest tests with green `tsc`, ESLint, and `next build`. (Afternoon session — 2h 12m.)
**Learned:** Next.js 16 Cache Components requires `export const instant = false` on dynamic `/shared/[token]` pages so OG metadata renders in `<head>` for link crawlers, and reviewing real screenshots catches subtle logic mismatches (such as list-price downgrade selection vs. post-cache Top 3 ranking on `gpt-5.2`).
**Stuck on:** Finalizing the 3 real customer interviews for `CUSTOMER_CONVERSATIONS.md`, recording the demo video, and confirming Lighthouse mobile scores on the live deployed URL.
**Tomorrow:** Finish any final bug polish (including aligning downgrade selection with post-cache cost), complete real customer conversations, verify live deployment and Lighthouse scores, update `README.md` with the live URL and demo link, and submit.

## Day 6 — 2026-12-20
**Hours worked:** 0
**Shipped today:** Added the demo video link to `README.md`, cleaned up `RETRO.md` formatting and self-rating depth, aligned test counts (`53`) and repository clone URL in `README.md` and `RETRO.md`, and audited all required submission files against the assignment brief. (Update `Hours worked` once final edits, deployment checks, and submission wrap-up are complete.)
**Learned:** Checking exact rubric formatting and word-count bounds before pushing catches subtle gaps like missing build-log fields, stale test counts, and short retrospective sections that automated first-pass reviews flag.
**Stuck on:** Completing the three real customer interviews required for `CUSTOMER_CONVERSATIONS.md` and confirming Lighthouse mobile scores on the live deployed URL.
**Tomorrow:** Round 1 submission complete — pending live URL check, real customer conversation notes, and final Google Form submission before 11:59 PM IST.
