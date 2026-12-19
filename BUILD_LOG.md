# Build Log

> Note: Review and adjust exact hours worked and personal reflections before submitting so every line matches your actual schedule and `git log`.

## Day 1 — 2026-12-15
**Hours worked:** TODO (fill actual hours)
**Shipped today:** Bootstrapped Next.js 16 + TypeScript + Tailwind v4 project (`95c9d27`) and verified repo setup.
**Learned:** Next.js App Router lets the interactive calculator, server-side Gemini intake route, and dynamic OG image live in one repo with zero secrets in the client bundle.
**Stuck on:** Mapping out which providers and billing quirks (prompt cache writes, storage hours, peak pricing) need to be modeled cleanly from day one.
**Tomorrow:** Build the deterministic pricing catalog, cost engine, MongoDB persistence, and Resend email integration.

## Day 2 — 2026-12-16
**Hours worked:** 0
**Shipped today:** No commits pushed today (research day / pause between commit `95c9d27` and MVP build).
**Learned:** Gathering official pricing docs for six providers takes longer than expected because caching and batch rules differ across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Together AI.
**Stuck on:** Reconciling DeepSeek peak vs. off-peak rates and Gemini cache storage charges into one unified schema.
**Tomorrow:** Implement `pricing.ts`, `costEngine.ts`, `/api/intake`, MongoDB report saving, and email delivery.

## Day 3 — 2026-12-17
**Hours worked:** TODO (fill actual hours)
**Shipped today:** Shipped MVP with MongoDB & Resend (`02e5b78`), advanced provider-specific pricing (`1753c99`), dark mode & improved optimizer (`f4e6f2b`), automated Vitest workflow (`79c794e`), and CI MongoDB env fix (`a8b3609`).
**Learned:** Separately priced Anthropic cache writes (`5m`/`1h`), Gemini hourly storage, and DeepSeek peak pricing matter a lot at high volume; hiding unsupported features prevents impossible numbers.
**Stuck on:** Getting CI build to pass without a live `MONGODB_URI` secret in GitHub Actions.
**Tomorrow:** Improve saved report history, homepage polish, and fix TypeScript issues flagged by CI.

## Day 4 — 2026-12-18
**Hours worked:** TODO (fill actual hours)
**Shipped today:** Improved report management, sharing flow, and homepage (`14626ff`); fixed layout TypeScript error in CI (`2b7f81f`).
**Learned:** SHA-256 hashing random share tokens before storing in MongoDB keeps public URLs safe from database read leaks while still supporting instant lookup.
**Stuck on:** Auditing every assignment PDF requirement against the repo — noticed missing lever ordering (routing + Meterline 20%), inferred-field markers, dynamic OG cards, rate limiting, and all root Markdown deliverables.
**Tomorrow:** Close all MVP gaps, redesign UI away from generic neon SaaS styling, add tests for lever non-double-counting and LLM intake validation, and draft documentation.

## Day 5 — 2026-12-19
**Hours worked:** TODO (fill actual hours)
**Shipped today:** Completed model catalog (active flagship/mid/small SKUs incl. Llama on Together, `gpt-5-nano`, `gemini-3.1-pro`, `gemini-3.6-flash`, `mistral-medium-3.5`); added 6 canonical task types, sequential non-double-counted lever attribution + routing + Meterline 20% discount; extracted `intakeValidator.ts` with `inferredFields`, 15s timeout, per-IP rate limiting & $5/day cap; converted `/shared/[token]` to SSR with dynamic `opengraph-image.tsx` & Twitter/X cards; isolated leads in separate MongoDB collection with company/role/spend band & share URL in email; redesigned UI to an editorial financial ledger style with Recharts `LeverChart`, `localStorage` form restore, `>$1,000/mo` CTA, and `<$50/mo` honest state; expanded suite to 45 passing Vitest tests; drafted engineering and entrepreneurial Markdown docs.
**Learned:** React 19 ESLint's `react-hooks/set-state-in-effect` catches synchronous hydration reads from `localStorage` — deferring inside `requestAnimationFrame` resolves cascading renders cleanly. Also, Next.js App Router forbids exporting non-handler constants from `route.ts`, so prompt text belongs in `src/lib/intakePrompt.ts`.
**Stuck on:** Gathering 3 real customer interviews for `CUSTOMER_CONVERSATIONS.md`, verifying live deployment env vars, and capturing screenshots/demo video.
**Tomorrow:** Run real customer conversations, verify live deployment Lighthouse mobile scores (Perf ≥ 85, A11y ≥ 90, BP ≥ 90), record demo video, commit final polish on Day 6, and submit.

## Day 6 — 2026-12-20
**Hours worked:** TODO (fill actual hours after Day 6 work)
**Shipped today:** TODO (record final deployment, Lighthouse checks, screenshots, customer conversation updates, and README links).
**Learned:** TODO
**Stuck on:** TODO
**Tomorrow:** Assignment submitted — review follow-up notes for Round 2.
