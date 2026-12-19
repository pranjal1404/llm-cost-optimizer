import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import LeverChart from "@/components/LeverChart";
import { getPublicSharedReport } from "@/lib/sharedReport";
import { formatQualityLabel } from "@/lib/modelSuitability";

// Public share reports contain live dynamic token lookups and must render OG metadata in <head>.
export const instant = false;

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const report = await getPublicSharedReport(token);

  if (!report) {
    return {
      title: "Shared Report Unavailable — TokenTally",
      description: "This LLM cost audit link could not be found.",
    };
  }

  const savings = report.totals.savings;
  const annual = report.totals.annualSavings;
  const pct = report.totals.savingsPercentage;
  const title =
    savings >= 50
      ? `${formatUsd(annual)}/yr LLM savings found — TokenTally`
      : "LLM stack cost check — already efficient — TokenTally";
  const description =
    savings >= 50
      ? `${formatUsd(report.totals.currentCost)}/mo → ${formatUsd(
          report.totals.optimizedCost
        )}/mo (${pct.toFixed(1)}% lower). Public report with email and company removed.`
      : `Monthly spend of ${formatUsd(report.totals.currentCost)} checked across six providers. Run your own audit free.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const report = await getPublicSharedReport(token);

  if (!report) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader active="shared" />
        <main className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-6 py-24 text-center">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
            404 · Not found
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            This report link is unavailable
          </h1>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
            The share token may be invalid or the report was deleted by its creator.
          </p>
          <Link
            href="/analyze"
            className="mt-7 inline-flex items-center gap-2 rounded-md bg-[var(--foreground)] px-5 py-2.5 text-sm font-medium text-[var(--background)] transition hover:opacity-90"
          >
            Run a new audit <ArrowRight size={15} />
          </Link>
        </main>
      </div>
    );
  }

  const { totals, workloads } = report;
  const hasLevers =
    totals.downgradeSavings !== undefined ||
    totals.cachingSavings !== undefined ||
    totals.batchSavings !== undefined ||
    totals.routingSavings !== undefined;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader active="shared" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12 sm:px-6 sm:py-16">
        <header className="border-b border-[var(--border)] pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
              Public cost audit · Email &amp; company stripped
            </p>
            <p className="font-mono text-xs text-[var(--muted)]">
              {new Date(report.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            {totals.savings >= 50
              ? `${formatUsd(totals.annualSavings)} in estimated annual savings`
              : "This workload is already running lean"}
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {totals.savings >= 50
              ? "Calculated deterministically from published per-token prices with non-overlapping levers."
              : "Less than $50/month in self-serve savings detected — no inflated projections."}
          </p>
        </header>

        {/* Headline ledger */}
        <section className="mt-8 grid gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
          <div className="bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--muted)]">Current monthly</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              {formatUsd(totals.currentCost)}
            </p>
          </div>
          <div className="bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--muted)]">Optimized monthly</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              {formatUsd(totals.optimizedCost)}
            </p>
          </div>
          <div className="bg-[var(--accent-soft)] p-5">
            <p className="text-xs text-[var(--accent)]">Monthly savings</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--accent)]">
              {formatUsd(totals.savings)}
            </p>
          </div>
          <div className="bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--muted)]">Reduction</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
              {totals.savingsPercentage.toFixed(1)}%
            </p>
          </div>
        </section>

        {/* Lever chart */}
        {hasLevers && (
          <section className="mt-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="mb-5">
              <h2 className="text-base font-semibold">Savings by lever</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Applied sequentially so caching and batch savings are never double-counted on replaced models.
              </p>
            </div>
            <LeverChart
              data={{
                downgradeSavings: totals.downgradeSavings ?? 0,
                cachingSavings: totals.cachingSavings ?? 0,
                batchSavings: totals.batchSavings ?? 0,
                routingSavings: totals.routingSavings ?? 0,
              }}
            />
          </section>
        )}

        {/* Per-workload breakdown */}
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Workload breakdown</h2>

          <div className="mt-4 space-y-4">
            {workloads.map((item, idx) => {
              const current = item.levers?.baselineCost ?? item.result.currentCost;
              const optimized =
                item.levers?.selfServeOptimizedCost ?? item.result.optimizedCost;
              const savings =
                item.levers?.totalSelfServeSavings ?? item.result.savings;

              return (
                <article
                  key={idx}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
                    <div>
                      <p className="font-mono text-xs text-[var(--muted)]">
                        Line {idx + 1} · {item.workload.provider}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold">
                        {item.workload.model}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {item.workload.task} ·{" "}
                        {formatQualityLabel(item.workload.quality)} ·{" "}
                        {Number(item.workload.requests).toLocaleString()} req/mo
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <p className="text-xs text-[var(--muted)]">
                        {formatUsd(current)} → {formatUsd(optimized)}
                      </p>
                      <p className="mt-1 text-lg font-semibold text-[var(--accent)]">
                        Save {formatUsd(savings)}/mo
                      </p>
                    </div>
                  </div>

                  {item.levers?.reason && (
                    <p className="mt-4 text-sm leading-6 text-[var(--foreground)]">
                      {item.levers.reason}
                    </p>
                  )}

                  {item.recommendations.length > 0 && (
                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                            <th className="py-2 pr-4 font-medium">Option</th>
                            <th className="py-2 pr-4 font-medium">Tier</th>
                            <th className="py-2 pr-4 text-right font-medium">Est. monthly</th>
                            <th className="py-2 pr-4 text-right font-medium">Savings</th>
                            <th className="py-2 font-medium">Trade-off</th>
                          </tr>
                        </thead>
                        <tbody>
                          {item.recommendations.slice(0, 3).map((rec) => (
                            <tr
                              key={rec.model}
                              className="border-b border-[var(--border)] last:border-0"
                            >
                              <td className="py-3 pr-4">
                                <div className="font-medium text-[var(--foreground)]">
                                  {rec.model}
                                </div>
                                <a
                                  href={rec.source}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[var(--muted)] hover:underline"
                                >
                                  {rec.provider} <ExternalLink size={10} />
                                </a>
                              </td>
                              <td className="py-3 pr-4 text-[var(--muted)]">
                                {rec.tier ?? "Verified tier"}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono tabular-nums">
                                {formatUsd(rec.estimatedMonthlyCost)}
                              </td>
                              <td className="py-3 pr-4 text-right font-mono font-medium tabular-nums text-[var(--accent)]">
                                {formatUsd(rec.monthlySavings)}
                              </td>
                              <td className="py-3 text-[var(--muted)]">
                                {rec.tradeOff ?? rec.qualityNote}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Growth loop CTA */}
        <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">
              Curious what your own LLM bill could look like?
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Free, deterministic audit across six providers. No account required.
            </p>
          </div>
          <Link
            href="/analyze"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[var(--foreground)] px-5 py-2.5 text-sm font-medium text-[var(--background)] transition hover:opacity-90"
          >
            Audit my workload <ArrowRight size={15} />
          </Link>
        </section>
      </main>
    </div>
  );
}
