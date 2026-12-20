# Retrospective


## 1. The hardest bug I hit, and how I found it

The trickiest issue wasn't a crash — it was a subtle double-counting flaw combined with a provider-feature leak when evaluating alternative models. Early recommendations carried over the user's current optimization settings directly onto cheaper models, and standalone caching calculations were computed against the original expensive model rather than the recommended replacement. That produced inflated savings numbers that looked impressive on a demo slide but wouldn't survive scrutiny from any engineer who actually reads an OpenAI or Anthropic invoice.

I first suspected a simple rounding or percentage bug in `calculateCost()` when comparing Anthropic cache-write pricing against Gemini batch pricing. Checking the math line by line showed `calculateCost()` was actually right for a single model — the flaw was at the orchestration layer where downgrade, caching, batch, and routing weren't ordered. I tried computing each lever independently against baseline first, which immediately revealed that their sum exceeded total savings whenever caching and downgrade were both non-zero. What fixed it was writing `calculateLeverBreakdown()` as a strict sequential pipeline (downgrade at list price → caching on target model only → batch on remaining traffic → easy-tier routing only if cheaper than target → optional Meterline 20% discount) and locking that invariant down with a Vitest test asserting `downgrade + caching + batch + routing === totalSelfServeSavings` to 6 decimal places.

## 2. A decision I reversed during the week, and what changed my mind

Halfway through the build, I reversed two closely linked choices: how we handled missing numbers from plain-English intake, and the visual aesthetic of the app.

On intake, my first version instructed Gemini to return `0` for every missing usage number instead of guessing. That sounded principled, because we never wanted the AI inventing bills. In practice, almost nobody knows exact input/output token counts when describing a support bot or nightly tagging job, so returning zeros forced users straight back into manual typing and made the AI intake feel broken. I reversed that decision to allow reasonable inferred defaults **only** when every guessed field is explicitly listed in `inferredFields`, outlined in amber in the review UI, and editable before any cost calculation runs. That kept the tool honest without punishing cold visitors.

Visually, the early build used a dark neon-emerald glow aesthetic with rounded pill buttons and a floating emoji theme toggle. It looked immediately like a generic AI-generated template, which hurt credibility for a financial tool asking engineers to trust dollar recommendations. Reversing to a warm-paper editorial ledger with `tabular-nums`, muted pine accents strictly for savings, and a compact header earned far more trust.

## 3. How my intake prompt evolved

An early version of the intake prompt accepted free-form strings for `task` and exposed deprecated models from the full catalog JSON. When a user pasted something realistic like:

> `"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."`

The early prompt returned `"task": "ticket tagging"` and sometimes picked `gpt-4.1-mini` (marked deprecated in our catalog) or omitted `inferredFields`, leaving `inputTokens: 0`. Downstream, `modelSuitability.ts` rejected `"ticket tagging"` because it didn't match an exact key, so the results page showed zero recommendations for the second line — the exact workload with the biggest potential savings.

I fixed this in three steps: (1) filtered deprecated SKUs out of `availableModelsForPrompt` before injecting them into the system prompt, (2) constrained `task` to the six exact canonical strings in `CANONICAL_TASKS`, and (3) added `inferredFields` to both the prompt instructions and Zod schema so the UI highlights inferred estimates (like mapping `"GPT-4-class"` → `gpt-5.2` and `"long system prompt"` → repeated prefix cache %). I also backed every prompt rule with deterministic checks in `intakeValidator.ts` and unit tests covering malformed JSON, hallucinated model IDs, and invalid feature flags.

## 4. How I used AI coding tools

I used Antigravity & ChatGPT as a pair-programming partner for scaffolding repetitive UI components, drafting initial boilerplate for API routes and Markdown documentation, generating comprehensive edge-case Vitest specs, and reviewing code for React/Next.js lint issues.

I intentionally did **not** trust AI tools blindly with three things: (1) **official provider pricing numbers and benchmark tier claims**, which had to be checked against live provider docs and cited in `PRICING_SOURCES.md` and `MODEL_TIERS.md`; (2) **cost-engine math invariants**, which I verified by hand and locked down with strict unit tests; and (3) **customer conversations or business claims**, which can only come from real interviews.

One concrete mistake I caught: an AI-generated edit exported `INTAKE_SYSTEM_INSTRUCTION` directly from `src/app/api/intake/route.ts`, which violates Next.js App Router route export rules and breaks production `next build`. Catching that during review meant moving the prompt constant into `src/lib/intakePrompt.ts` before committing. Another check caught React 19 ESLint's `react-hooks/set-state-in-effect` error on synchronous `localStorage` hydration inside `useEffect`.

## 5. Self-ratings (1–10)

- **Discipline:** `7/10` — I started early on Day 1 and spread meaningful commits across the week to ship all six MVP features, tests, and documentation, though a mid-week pacing gap forced a heavier polish sprint on Day 5.
- **Code quality:** `8/10` — The codebase uses strict TypeScript, separates pure deterministic pricing and validation modules from Next.js route handlers, and backs key invariants with 53 passing Vitest tests covering cost math, lever ordering, security, and LLM output validation.
- **Design sense:** `8/10` — Rebuilding the early generic dark-neon template into a calm editorial financial ledger with `tabular-nums`, restrained pine accents reserved strictly for savings, and accessible contrast made the results page far easier to read and trust.
- **Problem-solving:** `8/10` — Tracking down and eliminating sequential lever double-counting, isolating PII into a separate `leads` collection, and resolving Next.js App Router constraints for dynamic OG metadata required debugging root causes rather than patching symptoms.
- **Product thinking:** `7/10` — Honest low-savings messaging, amber-flagged inferred fields for human review, and a PII-stripped public share loop align cleanly with Meterline's lead-generation funnel, though real customer conversations will sharpen the defaults and copy further.
