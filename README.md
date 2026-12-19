# TokenTally — LLM Cost Audit by Meterline

TokenTally is a free, no-login web app that helps engineering leads and founders audit monthly LLM API spend across six providers and uncover deterministic savings from model downgrades, prompt caching, batch pricing, and easy-tier routing. It serves as both a practical cost-audit worksheet and a qualified lead-generation asset for Meterline.

- **Live URL:** `TODO: add deployed Vercel/Netlify URL before submitting`
- **Demo Video:** `TODO: add 60–90s Loom / YouTube demo link before submitting`

## Screenshots

### Homepage & Sample Audit Sheet
![TokenTally homepage and sample audit sheet](docs/screenshots/home.png)

### Plain-English Intake & Workload Form
![Plain-English intake and editable workload form](docs/screenshots/analyze.png)

### Results Overview & Sequential Lever Chart
![Results headline numbers and sequential lever savings chart](docs/screenshots/results.png)

### Line-by-Line Breakdown, Top 3 Alternatives & Lead Capture
![Line breakdown, top 3 model options, and save/email form](docs/screenshots/breakdown.png)

## Features

- **6 providers, 18 active SKUs:** OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Together AI (Llama, Qwen, MiniMax).
- **Plain-English AI intake (with fallback):** Translates natural-language descriptions into editable JSON workload lines via Gemini, flags every inferred field in amber for review, enforces a hard `$5/day` spend cap and 15-second timeout, and falls back gracefully to the manual form.
- **Deterministic cost engine:** Sequential, non-double-counted lever attribution (`downgrade → caching → batch → routing → optional Meterline 20% committed capacity`).
- **Lead capture & public sharing:** MongoDB persistence (`reports` and separate `leads` collections), Resend transactional emails with report links, rate limiting per IP, dynamic OG image cards (`next/og`), and PII-stripped `/shared/[token]` pages.
- **Automated quality gates:** 45 Vitest unit tests + GitHub Actions CI (`lint`, `tsc --noEmit`, `vitest --run`, `next build`).

## Quick Start

```bash
git clone <your-repo-url>
cd tokentally
npm install
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.local`)

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `MONGODB_URI` | Yes (for saving/sharing) | MongoDB connection string (`llm_cost_optimizer` database) |
| `GEMINI_API_KEY` | Optional | Enables plain-English AI intake; manual form works without it |
| `GEMINI_MODEL` | Optional | Overrides default `gemini-3.5-flash-lite` |
| `RESEND_API_KEY` | Optional | Sends transactional email links on lead capture |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address (defaults to `onboarding@resend.dev`) |

### Scripts

```bash
npm run lint          # ESLint
npx tsc --noEmit      # TypeScript check
npm test -- --run     # 45 Vitest tests
npm run build         # Production Next.js build
```

### Deploy (Vercel)

1. Push the repository to GitHub (ensure `.github/workflows/ci.yml` passes green).
2. Import the `tokentally` folder into Vercel as a Next.js project.
3. Add `MONGODB_URI`, `GEMINI_API_KEY`, and `RESEND_API_KEY` in Project Settings → Environment Variables.
4. Deploy and verify `/`, `/analyze`, `/analyze/result`, and a `/shared/[token]` link (plus its OG image preview).

## Decisions (5 Trade-offs)

1. **Deterministic math over LLM recommendations:** Using an LLM to calculate costs or pick cheaper models invites hallucinated prices and double-counted discounts. Keeping AI strictly inside `/api/intake` keeps recommendations reproducible, testable, and $0 per calculation.
2. **Sequential lever ordering instead of additive percentages:** Summing standalone savings from model downgrades, caching, and batch pricing wildly overstates real savings. We compute each lever sequentially on the remaining balance from the previous step so totals match reality.
3. **Separate `leads` collection from public `reports`:** Storing email and company on the same document as shareable report data creates an accidental leak vector. Isolating PII in `leads` plus using explicit MongoDB projections guarantees `/shared/[token]` never exposes private info.
4. **In-memory rate limiting + $5/day cap for MVP:** Avoids provisioning Redis during a 6-day build while still enforcing per-IP throttling and a hard dollar budget. We documented the exact swap to Upstash Redis in `ARCHITECTURE.md` for 10,000 reports/day.
5. **Conservative tiering with explicit caveats over synthetic benchmark scores:** No public leaderboard runs all six task types on identical prompts. Rather than inventing fake numeric scores, we grouped models by official documentation and task complexity, flagged inferred inputs, and reminded users to eval real prompts before migrating.

## Documentation Map

- Engineering: [ARCHITECTURE.md](./ARCHITECTURE.md) · [TESTS.md](./TESTS.md) · [PROMPTS.md](./PROMPTS.md) · [PRICING_SOURCES.md](./PRICING_SOURCES.md) · [MODEL_TIERS.md](./MODEL_TIERS.md) · [BUILD_LOG.md](./BUILD_LOG.md) · [RETRO.md](./RETRO.md)
- Entrepreneurial: [GTM.md](./GTM.md) · [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY.md](./LANDING_COPY.md) · [METRICS.md](./METRICS.md)
