
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Layers3 } from "lucide-react";

type SharedReport = {
  _id: string;
  createdAt: string;
  totals: {
    currentCost: number;
    optimizedCost: number;
    savings: number;
    annualSavings: number;
    savingsPercentage: number;
  };
  workloads: {
    workload: {
      provider: string;
      model: string;
      task: string;
      quality: string;
    };
    result: {
      currentCost: number;
      optimizedCost: number;
      savings: number;
    };
    recommendations: {
      provider: string;
      model: string;
      estimatedMonthlyCost: number;
      monthlySavings: number;
      savingsPercentage: number;
      source: string;
      qualityNote: string;
    }[];
  }[];
};

function SharedReportContent() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [report, setReport] = useState<SharedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;

    async function fetchReport() {
      try {
        const response = await fetch(
          `/api/shared/${encodeURIComponent(token)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load shared report."
          );
        }

        setReport(data.report);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchReport();
  }, [token]);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);

  const pageBackground =
    "min-h-screen bg-white text-zinc-950 transition-colors duration-200 dark:bg-[#09090b] dark:text-white";

  const cardStyle =
    "rounded-2xl border border-zinc-200 bg-white p-6 dark:border-white/10 dark:bg-[#141417]";

  const mutedText = "text-zinc-500 dark:text-zinc-400";

  if (loading) {
    return (
      <main className={`${pageBackground} flex items-center justify-center`}>
        <p className={mutedText}>Loading shared report...</p>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className={`${pageBackground} flex items-center justify-center px-6`}>
        <div className="max-w-md text-center">
          <h1 className="mb-3 text-3xl font-bold">
            Report unavailable
          </h1>

          <p className={mutedText}>
            {error || "This report could not be found."}
          </p>

          <Link
            href="/"
            className="mt-7 inline-flex items-center justify-center rounded-full bg-emerald-400 px-7 py-3 font-semibold text-black transition hover:bg-emerald-300"
          >
            Go to homepage
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={pageBackground}>
      {/* Navigation */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400 text-black">
            <Layers3 size={21} />
          </div>

          <span className="text-xl font-bold tracking-tight">
            Token<span className="text-emerald-500 dark:text-emerald-400">Tally</span>
          </span>
        </Link>

        <Link
          href="/"
          className={`text-sm transition hover:text-emerald-600 dark:hover:text-emerald-400 ${mutedText}`}
        >
          Back to homepage
        </Link>
      </nav>

      <div className="mx-auto max-w-5xl px-6 pb-20 pt-12">
        {/* Header */}
        <header className="mb-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-400/5 px-4 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-300">
            SHARED COST ANALYSIS
          </div>

          <h1 className="mb-3 text-4xl font-bold tracking-tight md:text-5xl">
            Your cost analysis
          </h1>

          <p className={mutedText}>
            Shared AI workload cost report
          </p>

          <p className={`mt-4 text-sm ${mutedText}`}>
            Created: {new Date(report.createdAt).toLocaleString()}
          </p>
        </header>

        {/* Cost Summary */}
        <section className="mb-8 grid gap-4 md:grid-cols-3">
          <div className={cardStyle}>
            <p className={`text-sm ${mutedText}`}>
              Current monthly cost
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              {formatCurrency(report.totals.currentCost)}
            </h2>
          </div>

          <div className={cardStyle}>
            <p className={`text-sm ${mutedText}`}>
              Optimized monthly cost
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              {formatCurrency(report.totals.optimizedCost)}
            </h2>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-400/5 p-6">
            <p className={`text-sm ${mutedText}`}>
              Monthly savings
            </p>

            <h2 className="mt-3 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(report.totals.savings)}
            </h2>
          </div>
        </section>

        {/* Savings Overview */}
        <section className={`${cardStyle} mb-10`}>
          <h2 className="mb-6 text-xl font-semibold">
            Savings overview
          </h2>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className={`text-sm ${mutedText}`}>
                Annual savings
              </p>

              <p className="mt-2 text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(report.totals.annualSavings)}
              </p>
            </div>

            <div>
              <p className={`text-sm ${mutedText}`}>
                Estimated reduction
              </p>

              <p className="mt-2 text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                {report.totals.savingsPercentage.toFixed(1)}%
              </p>
            </div>
          </div>
        </section>

        {/* Workload Breakdown */}
        <section>
          <div className="mb-6">
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              Detailed analysis
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              Workload breakdown
            </h2>
          </div>

          <div className="space-y-6">
            {report.workloads.map((item, index) => (
              <article key={index} className={cardStyle}>
                <div className="mb-6">
                  <p className="mb-3 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    WORKLOAD {index + 1}
                  </p>

                  <h3 className="text-xl font-semibold">
                    {item.workload.model}
                  </h3>

                  <p className={`mt-1 text-sm ${mutedText}`}>
                    {item.workload.provider}
                  </p>

                  <p className="mt-4 text-sm leading-7 text-zinc-700 dark:text-zinc-300">
                    Task: {item.workload.task}
                  </p>

                  <p className={`mt-1 text-sm ${mutedText}`}>
                    Quality: {item.workload.quality}
                  </p>
                </div>

                <div className="mb-6 grid gap-5 border-t border-zinc-200 pt-5 dark:border-white/10 sm:grid-cols-3">
                  <div>
                    <p className={`text-sm ${mutedText}`}>
                      Current cost
                    </p>

                    <p className="mt-2 font-semibold">
                      {formatCurrency(item.result.currentCost)}
                    </p>
                  </div>

                  <div>
                    <p className={`text-sm ${mutedText}`}>
                      Optimized cost
                    </p>

                    <p className="mt-2 font-semibold">
                      {formatCurrency(item.result.optimizedCost)}
                    </p>
                  </div>

                  <div>
                    <p className={`text-sm ${mutedText}`}>
                      Monthly savings
                    </p>

                    <p className="mt-2 font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(item.result.savings)}
                    </p>
                  </div>
                </div>

                {item.recommendations.length > 0 && (
                  <div className="border-t border-zinc-200 pt-5 dark:border-white/10">
                    <h4 className="mb-4 font-semibold">
                      Recommended alternatives
                    </h4>

                    <div className="space-y-3">
                      {item.recommendations.map(
                        (recommendation, recommendationIndex) => (
                          <div
                            key={recommendationIndex}
                            className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/5 dark:bg-[#18181b]"
                          >
                            <p className="font-semibold">
                              {recommendation.model}
                            </p>

                            <p className={`mt-1 text-sm ${mutedText}`}>
                              {recommendation.provider}
                            </p>

                            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm">
                              <span>
                                Estimated monthly cost:{" "}
                                <strong>
                                  {formatCurrency(
                                    recommendation.estimatedMonthlyCost
                                  )}
                                </strong>
                              </span>

                              <span className="text-emerald-600 dark:text-emerald-400">
                                Potential savings:{" "}
                                <strong>
                                  {formatCurrency(
                                    recommendation.monthlySavings
                                  )}
                                </strong>
                              </span>

                              <span>
                                Savings percentage:{" "}
                                <strong>
                                  {recommendation.savingsPercentage.toFixed(1)}%
                                </strong>
                              </span>
                            </div>

                            <p className={`mt-4 text-xs leading-6 ${mutedText}`}>
                              {recommendation.qualityNote}
                            </p>

                            <p className={`mt-2 text-xs ${mutedText}`}>
                              Pricing source: {recommendation.source}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 border-t border-zinc-200 pt-8 text-center text-sm text-zinc-500 dark:border-white/5 dark:text-zinc-500">
          <p>
            © 2026 TokenTally. Built for smarter AI spending.
          </p>

          <p className="mt-2">
            Estimates are based on the workload details provided.
          </p>
        </footer>
      </div>
    </main>
  );
}

export default function SharedReportPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-white text-zinc-500 dark:bg-[#09090b] dark:text-zinc-400">
          Loading shared report...
        </main>
      }
    >
      <SharedReportContent />
    </Suspense>
  );
}
