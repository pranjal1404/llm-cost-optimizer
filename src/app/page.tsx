import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";

const SAMPLE_LINES = [
  {
    workload: "Support chatbot",
    current: "claude-sonnet-4-6",
    volume: "40,000 req/mo",
    before: "$1,320",
    after: "$294",
    move: "Move to gpt-5.4-mini + 60% prefix cache",
  },
  {
    workload: "Nightly ticket tagging",
    current: "gpt-5.2",
    volume: "200,000 req/mo",
    before: "$910",
    after: "$28",
    move: "Move to gpt-5-nano + 100% batch API",
  },
  {
    workload: "Code review assistant",
    current: "claude-opus-4-7",
    volume: "12,000 req/mo",
    before: "$1,140",
    after: "$684",
    move: "Stay frontier + cache + route 25% easy diffs",
  },
];

const MOCKED_QUOTES = [
  {
    quote:
      "We spent two months assuming caching would fix a $4k bill. Running the numbers showed switching our nightly classifier mattered 10× more.",
    author: "Example quote (mocked)",
    role: "Staff Engineer, Series A SaaS",
  },
  {
    quote:
      "The fact that it told us not to downgrade our code-review line made me actually trust the rest of the spreadsheet.",
    author: "Example quote (mocked)",
    role: "CTO, Developer Tools",
  },
];

const FAQS = [
  {
    q: "Is my data stored?",
    a: "Your workload form stays in your browser's localStorage so you don't lose work on reload. We only write a report to our database when you click Save or Email report. Public share links strictly strip your email and company name.",
  },
  {
    q: "How accurate is this?",
    a: "Every calculation is deterministic arithmetic using published per-token rates checked against official provider pricing pages (see PRICING_SOURCES.md). Real bills can still differ due to reasoning tokens, cache TTL misses, or regional surcharges — validate output quality on real prompts before switching.",
  },
  {
    q: "Why don't you just use an LLM to recommend models?",
    a: "LLMs hallucinate prices and double-count discounts. We use an LLM in exactly one place — translating plain English into editable form fields — and run all pricing math, lever ordering, and recommendations in tested TypeScript.",
  },
  {
    q: "Do levers like caching and downgrading get double-counted?",
    a: "No. Levers run sequentially: (1) model downgrade at list price, (2) prompt caching on the target model only, (3) batch pricing on what remains, (4) routing easy requests to a small model only if cheaper than the target, and (5) Meterline's optional 20% committed capacity discount.",
  },
  {
    q: "What if my setup is already cheap?",
    a: "If estimated savings are under $50/month, we say so plainly and skip the sales pitch. You can leave your email to get notified when provider list prices drop for your stack.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader active="home" />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-16 sm:px-6 sm:pt-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                Free audit · 6 providers · No login required
              </p>
              <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
                Find out what you overpay on LLM APIs.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-[var(--muted)]">
                Compare model tiers, prompt caching, batch pricing, and easy-tier
                routing across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and
                Together AI.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/analyze"
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--foreground)] px-5 py-3 text-sm font-medium text-[var(--background)] transition hover:opacity-90"
                >
                  Run free cost audit <ArrowRight size={15} />
                </Link>
                <a
                  href="#methodology"
                  className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-medium text-[var(--foreground)] transition hover:border-[var(--foreground)]/40"
                >
                  How the math works
                </a>
              </div>
              <p className="mt-4 text-xs text-[var(--muted)]">
                Email is only asked after you see your numbers.
              </p>
            </div>

            {/* Key stats sidebar */}
            <div className="border-t border-[var(--border)] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <dl className="grid grid-cols-2 gap-6">
                <div>
                  <dt className="text-xs text-[var(--muted)]">Providers tracked</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    6
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Active SKUs</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    18
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">Levers ordered</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    5 steps
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--muted)]">AI used for math</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                    0%
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Illustrative audit ledger preview */}
        <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-6">
          <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-5 py-3">
              <span className="font-mono text-xs font-medium text-[var(--foreground)]">
                Sample audit sheet · Illustrative workload
              </span>
              <span className="font-mono text-xs text-[var(--muted)]">
                $3,370/mo → $1,006/mo · Save $28,368/yr
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                    <th className="px-5 py-3 font-medium">Workload</th>
                    <th className="px-5 py-3 font-medium">Current model</th>
                    <th className="px-5 py-3 font-medium">Recommended change</th>
                    <th className="px-5 py-3 text-right font-medium">Today</th>
                    <th className="px-5 py-3 text-right font-medium">After</th>
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE_LINES.map((row) => (
                    <tr
                      key={row.workload}
                      className="border-b border-[var(--border)] last:border-0"
                    >
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[var(--foreground)]">
                          {row.workload}
                        </div>
                        <div className="font-mono text-xs text-[var(--muted)]">
                          {row.volume}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[var(--muted)]">
                        {row.current}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--foreground)]">
                        {row.move}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[var(--muted)]">
                        {row.before}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-[var(--accent)]">
                        {row.after}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Methodology / Order of levers */}
        <section
          id="methodology"
          className="border-y border-[var(--border)] bg-[var(--surface-muted)] py-20"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                Why engineers trust the output
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                Strict lever ordering so savings never double-count.
              </h2>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                Most calculators multiply caching discounts on top of models you
                shouldn&apos;t be running in the first place. TokenTally applies each
                lever strictly to the remaining balance from the step before it.
              </p>
            </div>

            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ["01", "Downgrade", "Compare list price against the cheapest model meeting your task quality bar."],
                ["02", "Prompt cache", "Apply real cache read, write, and storage rates on the target model only."],
                ["03", "Batch pricing", "Discount only the share of requests that can wait up to 24 hours."],
                ["04", "Routing", "Shift easy traffic to a small model with stated per-task split ratios."],
                ["05", "Meterline (-20%)", "Optional committed-capacity discount shown separately on top."],
              ].map(([step, title, desc]) => (
                <li
                  key={step}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <span className="font-mono text-xs text-[var(--accent)]">
                    {step}
                  </span>
                  <h3 className="mt-3 text-sm font-semibold">{title}</h3>
                  <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
                    {desc}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Mocked social proof */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold tracking-tight">
              What teams check before switching
            </h2>
            <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-[11px] text-[var(--muted)]">
              Placeholder quotes · Mocked for preview
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {MOCKED_QUOTES.map((item, idx) => (
              <blockquote
                key={idx}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
              >
                <p className="text-sm leading-7 text-[var(--foreground)]">
                  &ldquo;{item.quote}&rdquo;
                </p>
                <footer className="mt-4 text-xs text-[var(--muted)]">
                  <strong className="font-medium text-[var(--foreground)]">
                    {item.author}
                  </strong>{" "}
                  · {item.role}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="border-t border-[var(--border)] bg-[var(--surface)] py-20"
        >
          <div className="mx-auto max-w-3xl px-5 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight">
              Frequently asked questions
            </h2>
            <dl className="mt-8 divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {FAQS.map((item) => (
                <div key={item.q} className="py-5">
                  <dt className="text-sm font-semibold text-[var(--foreground)]">
                    {item.q}
                  </dt>
                  <dd className="mt-2 text-sm leading-6 text-[var(--muted)]">
                    {item.a}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-8 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">
                Run your own numbers in two minutes.
              </h2>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[var(--muted)]">
                <li className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-[var(--accent)]" /> Plain-English intake or manual form
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-[var(--accent)]" /> Shareable link with PII stripped
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Check size={13} className="text-[var(--accent)]" /> Zero login wall
                </li>
              </ul>
            </div>
            <Link
              href="/analyze"
              className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[var(--foreground)] px-6 py-3 text-sm font-medium text-[var(--background)] transition hover:opacity-90"
            >
              Open calculator <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:px-6">
          <p>© 2026 TokenTally — a free tool by Meterline.</p>
          <p>All pricing sourced from official provider documentation.</p>
        </div>
      </footer>
    </div>
  );
}
