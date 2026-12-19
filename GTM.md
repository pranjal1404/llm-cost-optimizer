# Go-to-Market Strategy

## Target User

**Head of Engineering or Staff Backend Engineer at a Seed–Series B B2B SaaS company (15–120 employees)** spending **$5,000–$40,000/month** on OpenAI, Anthropic, or Gemini APIs across 2–5 production features (support copilot, extraction pipeline, internal RAG, code helper). They have budget ownership for infra spend but no dedicated FinOps engineer.

## The Moment They Need This Tool

Two triggers force action: (1) the monthly AWS/OpenAI/Anthropic invoice jumps 30%+ after a usage spike, or (2) a board member or CFO asks *“what is our gross margin after LLM costs?”* during quarterly planning. That evening they search Google or X for *“OpenAI vs Claude vs Gemini cost calculator,” “prompt caching savings calculator,”* or *“how to cut LLM API bill without hurting quality.”*

## Where They Spend Time Online

- **Communities:** Hacker News (`Show HN` + comment threads on inference pricing), `r/LocalLLaMA`, `r/MachineLearning`, `r/SaaS`, and indie-founder/CTO Slack groups (Rands Leadership Slack, CTO Craft).
- **Newsletters:** Latent Space, Ben’s Bites, The Pragmatic Engineer, TLDR AI, and FinOps Foundation digests.
- **Discord & X:** LangChain, Vercel, OpenRouter, and Cursor Discords; X lists tracking AI infra engineers (`@swyx`, `@simonw`, `@karpathy`, `@emollick`, `@amasad`).

## First 100 Users in 30 Days (Zero Paid Budget)

1. **Publish a teardown post + interactive calculator (`Days 1–7`, target: 40 users):** Write a concrete breakdown on Hacker News (`Show HN`) and Dev.to: *“We audited a typical $3,400/mo SaaS LLM bill across 6 providers — why caching wasn’t the biggest lever.”* Include real numbers and link directly to a pre-filled `/analyze` example.
2. **Direct outreach via anonymized benchmark audits (`Days 8–18`, target: 25 users):** Find 30 founders/CTOs who recently complained publicly about OpenAI/Anthropic spend on X, Reddit, or HN. Reply helpfully with one non-obvious insight (e.g., batch pricing or switching nightly extraction) and share a public `/shared/[token]` report link pre-modeled for their stated volume.
3. **Price-drop alert posts (`Days 19–25`, target: 20 users):** Every time a provider updates pricing or launches a mini/flash tier, post a side-by-side table + shareable OG card in Discord channels and newsletters (Ben’s Bites / TLDR AI tip submissions).
4. **Partner cross-posts (`Days 26–30`, target: 15 users):** Ask 5 dev-tool bloggers writing LLM optimization guides to link TokenTally as the free worksheet instead of maintaining stale spreadsheets.

## One Distribution Channel Only Meterline Could Use

**Live invoice-audit links baked into Meterline’s outbound sales and router onboarding.** Because Meterline sells committed-use capacity *and* runs a routing gateway, sales reps and existing gateway users can share anonymized `/shared/[token]` audit links showing real routed traffic splits from anonymized production cohorts — turning every sales call and customer QBR into a verifiable, shareable benchmark that standalone calculators cannot access.

## What Good Week-1 Numbers Look Like

- **250–400 unique visitors** arriving from HN / X / direct links
- **100+ completed cost audits** (≥ 30% visit-to-calculate rate)
- **20+ email captures** (≥ 20% audit-to-lead rate)
- **10+ public share links created** with ≥ 15% viral click-through back to `/analyze`
- **3–5 qualified high-savings leads** (≥ $1,000/month savings) requesting a Meterline review call
