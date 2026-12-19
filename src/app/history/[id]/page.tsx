"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Copy, Share2 } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import LeverChart from "@/components/LeverChart";

type SavedReport = {
  _id: string;
  createdAt: string;
  totals: {
    currentCost: number;
    optimizedCost: number;
    savings: number;
    annualSavings: number;
    savingsPercentage: number;
    downgradeSavings?: number;
    cachingSavings?: number;
    batchSavings?: number;
    routingSavings?: number;
  };
  workloads: Array<{
    workload: {
      name?: string;
      provider?: string;
      model?: string;
      task?: string;
    };
    result: {
      currentCost: number;
      optimizedCost: number;
      savings: number;
    };
    levers?: {
      baselineCost: number;
      targetModel: string;
      selfServeOptimizedCost: number;
      totalSelfServeSavings: number;
      reason: string;
    };
  }>;
};

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function SavedReportDetailsContent() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<SavedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadReport() {
      try {
        const browserId = localStorage.getItem("llm-cost-browser-id");
        if (!browserId) {
          throw new Error("No saved reports found in this browser.");
        }
        const response = await fetch(
          `/api/reports/${encodeURIComponent(params.id)}?browserId=${encodeURIComponent(browserId)}`
        );
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load saved report.");
        }
        setReport(data.report);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }
    loadReport();
  }, [params.id]);

  async function generateShareLink() {
    const browserId = localStorage.getItem("llm-cost-browser-id");
    if (!browserId || !report) return;
    setSharing(true);
    try {
      const response = await fetch(
        `/api/reports/${encodeURIComponent(report._id)}/share`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ browserId }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to generate share link.");
      }
      setShareUrl(data.shareUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to share.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader active="history" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            <ArrowLeft size={14} /> Back to saved reports
          </Link>
          {report && (
            <button
              type="button"
              onClick={generateShareLink}
              disabled={sharing}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium hover:border-[var(--foreground)]/40 disabled:opacity-60"
            >
              <Share2 size={13} />
              {sharing ? "Generating…" : "Generate public link"}
            </button>
          )}
        </div>

        {loading && <p className="text-sm text-[var(--muted)]">Loading report…</p>}
        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {shareUrl && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-xs">
            <a href={shareUrl} target="_blank" rel="noreferrer" className="break-all font-mono underline">
              {shareUrl}
            </a>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(shareUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1 rounded border border-[var(--accent-border)] bg-[var(--surface)] px-2.5 py-1 font-medium"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}

        {report && (
          <>
            <header className="border-b border-[var(--border)] pb-6">
              <p className="font-mono text-xs text-[var(--muted)]">
                Saved {new Date(report.createdAt).toLocaleString("en-US")}
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight">
                {formatUsd(report.totals.annualSavings)} estimated annual savings
              </h1>
            </header>

            <section className="mt-6 grid gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-3">
              <div className="bg-[var(--surface)] p-5">
                <p className="text-xs text-[var(--muted)]">Current monthly</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {formatUsd(report.totals.currentCost)}
                </p>
              </div>
              <div className="bg-[var(--surface)] p-5">
                <p className="text-xs text-[var(--muted)]">Optimized monthly</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                  {formatUsd(report.totals.optimizedCost)}
                </p>
              </div>
              <div className="bg-[var(--accent-soft)] p-5">
                <p className="text-xs text-[var(--accent)]">Monthly savings</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--accent)]">
                  {formatUsd(report.totals.savings)}
                </p>
              </div>
            </section>

            {(report.totals.downgradeSavings !== undefined ||
              report.totals.routingSavings !== undefined) && (
              <section className="mt-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                <h2 className="mb-4 text-sm font-semibold">Savings by lever</h2>
                <LeverChart
                  data={{
                    downgradeSavings: report.totals.downgradeSavings ?? 0,
                    cachingSavings: report.totals.cachingSavings ?? 0,
                    batchSavings: report.totals.batchSavings ?? 0,
                    routingSavings: report.totals.routingSavings ?? 0,
                  }}
                />
              </section>
            )}

            <section className="mt-8 space-y-4">
              {report.workloads.map((item, idx) => (
                <article
                  key={idx}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs text-[var(--muted)]">
                        Line {idx + 1} · {item.workload.provider}
                      </p>
                      <h3 className="mt-1 font-semibold">
                        {item.workload.model}
                        {item.levers?.targetModel &&
                          item.levers.targetModel !== item.workload.model && (
                            <span className="font-normal text-[var(--muted)]">
                              {" "}
                              → {item.levers.targetModel}
                            </span>
                          )}
                      </h3>
                    </div>
                    <div className="text-right font-mono text-sm tabular-nums">
                      <span className="text-[var(--muted)]">
                        {formatUsd(item.levers?.baselineCost ?? item.result.currentCost)} →{" "}
                        {formatUsd(item.levers?.selfServeOptimizedCost ?? item.result.optimizedCost)}
                      </span>
                      <p className="font-semibold text-[var(--accent)]">
                        Save {formatUsd(item.levers?.totalSelfServeSavings ?? item.result.savings)}/mo
                      </p>
                    </div>
                  </div>
                  {item.levers?.reason && (
                    <p className="mt-3 text-xs leading-5 text-[var(--muted)]">
                      {item.levers.reason}
                    </p>
                  )}
                </article>
              ))}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default function SavedReportDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-[var(--muted)]">
          Loading saved report…
        </div>
      }
    >
      <SavedReportDetailsContent />
    </Suspense>
  );
}
