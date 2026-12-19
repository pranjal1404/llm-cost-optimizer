# Landing Copy

## Hero Headline (9 words)
Find out what you overpay on LLM APIs.

## Hero Subheadline (22 words)
Compare model tiers, prompt caching, batch pricing, and easy-tier routing across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Together AI.

## Primary CTA Copy
`Run free cost audit` *(supporting note: “Email is only asked after you see your numbers.”)*

Secondary CTA: `How the math works`

## Social Proof Block *(Mocked — clearly labeled in UI)*

> “We spent two months assuming caching would fix a $4k bill. Running the numbers showed switching our nightly classifier mattered 10× more.”
> — **Example quote (mocked)**, Staff Engineer, Series A SaaS

> “The fact that it told us not to downgrade our code-review line made me actually trust the rest of the spreadsheet.”
> — **Example quote (mocked)**, CTO, Developer Tools

*(Note: Both quotes are explicitly tagged “Placeholder quotes · Mocked for preview” on the live homepage until replaced with verified customer testimonials.)*

## FAQ (5 Questions)

### 1. Is my data stored?
Your workload form stays in your browser's `localStorage` so you don't lose work on reload. We only write a report to our database when you click Save or Email report. Public share links strictly strip your email and company name.

### 2. How accurate is this?
Every calculation is deterministic arithmetic using published per-token rates checked against official provider pricing pages (see `PRICING_SOURCES.md`). Real bills can still differ due to reasoning tokens, cache TTL misses, or regional surcharges — validate output quality on real prompts before switching.

### 3. Why don't you just use an LLM to recommend models?
LLMs hallucinate prices and double-count discounts. We use an LLM in exactly one place — translating plain English into editable form fields — and run all pricing math, lever ordering, and recommendations in tested TypeScript.

### 4. Do levers like caching and downgrading get double-counted?
No. Levers run sequentially: (1) model downgrade at list price, (2) prompt caching on the target model only, (3) batch pricing on what remains, (4) routing easy requests to a small model only if cheaper than the target, and (5) Meterline's optional 20% committed capacity discount.

### 5. What if my setup is already cheap?
If estimated savings are under $50/month, we say so plainly and skip the sales pitch. You can leave your email to get notified when provider list prices drop for your stack.
