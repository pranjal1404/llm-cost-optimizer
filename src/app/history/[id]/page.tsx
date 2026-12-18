
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CircleDollarSign,
  TrendingDown,
  Layers3,
  FileText,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Share2,
  Copy,
  Check,
} from "lucide-react";

type SavedReport = {
  _id: string;
  workloads: {
    workload: {
      name?: string;
      provider?: string;
      model?: string;
    };
    result: {
      currentCost: number;
      optimizedCost: number;
      savings: number;
    };
    recommendations?: {
      provider?: string;
      model?: string;
      estimatedCost?: number;
      [key: string]: unknown;
    }[];
  }[];
  totals: {
    currentCost: number;
    optimizedCost: number;
    savings: number;
    annualSavings: number;
    savingsPercentage: number;
  };
  createdAt: string;
};

function SavedReportDetailsContent() {
  const params = useParams<{ id: string }>();

  const [report, setReport] = useState<SavedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [shareUrl, setShareUrl] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      try {
        const browserId = localStorage.getItem("llm-cost-browser-id");

        if (!browserId) {
          throw new Error("No saved reports were found in this browser.");
        }

        const response = await fetch(
          `/api/reports/${encodeURIComponent(params.id)}?browserId=${encodeURIComponent(browserId)}`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load report.");
        }

        if (!cancelled) {
          setReport(data.report);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load report."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadReport();

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  async function generateShareLink() {
    setSharing(true);
    setShareError("");
    setShareUrl("");
    setCopied(false);

    try {
      const browserId = localStorage.getItem("llm-cost-browser-id");

      if (!browserId) {
        throw new Error("Browser identifier not found.");
      }

      const response = await fetch(
        `/api/reports/${encodeURIComponent(params.id)}/share`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ browserId }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to generate share link.");
      }

      setShareUrl(data.shareUrl);
    } catch (err) {
      setShareError(
        err instanceof Error
          ? err.message
          : "Unable to generate share link."
      );
    } finally {
      setSharing(false);
    }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setShareError("Unable to copy the link. Please copy it manually.");
    }
  }

  function formatCurrency(amount: number) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-white text-zinc-700 transition-colors duration-200 dark:bg-[#09090b] dark:text-zinc-300">
        <RefreshCw
          size={28}
          className="animate-spin text-emerald-500 dark:text-emerald-400"
        />
        <p className="mt-4 text-sm font-medium">
          Loading saved report...
        </p>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-16 text-center transition-colors duration-200 dark:bg-[#09090b]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
          <AlertCircle size={32} />
        </div>

        <h1 className="mt-6 text-2xl font-bold text-zinc-950 dark:text-white">
          Unable to open report
        </h1>

        <p className="mt-3 max-w-md text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {error || "The requested report could not be found."}
        </p>

        <Link
          href="/history"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-black transition hover:bg-emerald-300"
        >
          <ArrowLeft size={16} />
          Back to saved reports
        </Link>
      </main>
    );
  }

  const summaryCards = [
    {
      label: "Current monthly cost",
      value: report.totals.currentCost,
      icon: CircleDollarSign,
      highlight: false,
    },
    {
      label: "Optimized monthly cost",
      value: report.totals.optimizedCost,
      icon: TrendingDown,
      highlight: true,
    },
    {
      label: "Monthly savings",
      value: report.totals.savings,
      icon: Sparkles,
      highlight: true,
    },
    {
      label: "Annual savings",
      value: report.totals.annualSavings,
      icon: CalendarDays,
      highlight: true,
    },
  ];

  return (
    <main className="min-h-screen bg-white px-4 py-10 text-zinc-950 transition-colors duration-200 dark:bg-[#09090b] dark:text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Back navigation */}
        <Link
          href="/history"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 transition hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400"
        >
          <ArrowLeft size={16} />
          Back to saved reports
        </Link>

        {/* Header */}
        <div className="mb-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-400/5 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
            <FileText size={14} />
            SAVED REPORT
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Saved Cost Analysis
          </h1>

          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
            <CalendarDays size={15} />
            Created on{" "}
            {new Date(report.createdAt).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>

        {/* Share report */}
        <section className="mb-8 rounded-2xl border border-emerald-500/20 bg-emerald-400/5 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Share2
                  size={20}
                  className="text-emerald-600 dark:text-emerald-400"
                />
                <h2 className="text-lg font-semibold">
                  Share this report
                </h2>
              </div>

              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Generate a public link that anyone can use to view this report.
              </p>
            </div>

            <button
              onClick={generateShareLink}
              disabled={sharing}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sharing ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Share2 size={16} />
                  Generate Share Link
                </>
              )}
            </button>
          </div>

          {shareUrl && (
            <div className="mt-5 border-t border-emerald-500/20 pt-5">
              <p className="mb-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                Your public share link is ready
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-700 outline-none dark:border-white/10 dark:bg-[#141417] dark:text-zinc-300"
                />

                <button
                  onClick={copyShareLink}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 px-5 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-400/10 dark:text-emerald-300"
                >
                  {copied ? (
                    <>
                      <Check size={16} />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={16} />
                      Copy Link
                    </>
                  )}
                </button>
              </div>

              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                Anyone with this link can view the shared report.
                Generating another link will invalidate this one.
              </p>
            </div>
          )}

          {shareError && (
            <p className="mt-4 flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
              <AlertCircle size={16} />
              {shareError}
            </p>
          )}
        </section>

        {/* Summary cards */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className={`rounded-2xl border p-5 transition hover:-translate-y-0.5 ${
                  item.highlight
                    ? "border-emerald-500/20 bg-emerald-400/5"
                    : "border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-[#141417]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    {item.label}
                  </p>

                  <Icon
                    size={19}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                </div>

                <p className="mt-3 text-2xl font-bold tracking-tight">
                  {formatCurrency(item.value)}
                </p>
              </div>
            );
          })}
        </section>

        {/* Overall savings */}
        <section className="mb-10 rounded-2xl border border-emerald-500/20 bg-emerald-400/5 p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <TrendingDown
                  size={20}
                  className="text-emerald-600 dark:text-emerald-400"
                />
                <h2 className="text-lg font-semibold">
                  Overall savings
                </h2>
              </div>

              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Estimated monthly cost reduction
              </p>
            </div>

            <p className="text-4xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {report.totals.savingsPercentage.toFixed(2)}%
            </p>
          </div>
        </section>

        {/* Workload breakdown heading */}
        <div className="mb-5">
          <div className="flex items-center gap-2">
            <Layers3
              size={21}
              className="text-emerald-600 dark:text-emerald-400"
            />
            <h2 className="text-2xl font-bold">
              Workload breakdown
            </h2>
          </div>

          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Detailed cost information and recommended alternatives for each workload.
          </p>
        </div>

        {/* Workload cards */}
        <div className="space-y-5">
          {report.workloads.map((item, index) => (
            <section
              key={index}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition duration-200 hover:border-emerald-400/40 hover:shadow-md dark:border-white/10 dark:bg-[#141417] dark:hover:border-emerald-400/30 sm:p-6"
            >
              {/* Workload information */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">
                    {item.workload?.name ||
                      item.workload?.model ||
                      `Workload ${index + 1}`}
                  </h3>

                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    {item.workload?.provider || "Provider not specified"}
                    {item.workload?.model
                      ? ` • ${item.workload.model}`
                      : ""}
                  </p>
                </div>

                <span className="rounded-full border border-emerald-500/20 bg-emerald-400/5 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                  Workload {index + 1}
                </span>
              </div>

              {/* Workload costs */}
              <div className="mt-6 grid gap-5 border-t border-zinc-200 pt-5 dark:border-white/10 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Current monthly cost
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {formatCurrency(item.result.currentCost)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Optimized monthly cost
                  </p>
                  <p className="mt-2 text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(item.result.optimizedCost)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Monthly savings
                  </p>
                  <p
                    className={`mt-2 text-xl font-semibold ${
                      item.result.savings >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {formatCurrency(item.result.savings)}
                  </p>
                </div>
              </div>

              {/* Recommended alternatives */}
              {item.recommendations &&
                item.recommendations.length > 0 && (
                  <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-white/10">
                    <div className="mb-4 flex items-center gap-2">
                      <Sparkles
                        size={18}
                        className="text-emerald-600 dark:text-emerald-400"
                      />
                      <h4 className="font-semibold">
                        Recommended alternatives
                      </h4>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {item.recommendations.map(
                        (recommendation, recommendationIndex) => (
                          <div
                            key={recommendationIndex}
                            className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/5 dark:bg-[#18181b]"
                          >
                            <p className="font-medium">
                              {recommendation.model ||
                                "Recommended model"}
                            </p>

                            {recommendation.provider && (
                              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                                {recommendation.provider}
                              </p>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function SavedReportDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen flex-col items-center justify-center bg-white text-zinc-700 dark:bg-[#09090b] dark:text-zinc-300">
          <RefreshCw
            size={28}
            className="animate-spin text-emerald-500 dark:text-emerald-400"
          />
          <p className="mt-4 text-sm font-medium">
            Loading saved report...
          </p>
        </main>
      }
    >
      <SavedReportDetailsContent />
    </Suspense>
  );
}
