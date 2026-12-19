"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, RefreshCw, Trash2 } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";

type SavedReport = {
  _id: string;
  workloads: {
    workload: {
      name?: string;
      provider?: string;
      model?: string;
    };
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

function getBrowserId() {
  let browserId = localStorage.getItem("llm-cost-browser-id");
  if (!browserId) {
    browserId = crypto.randomUUID();
    localStorage.setItem("llm-cost-browser-id", browserId);
  }
  return browserId;
}

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function HistoryPage() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    try {
      setLoading(true);
      setError("");
      const browserId = getBrowserId();
      const response = await fetch(
        `/api/reports?browserId=${encodeURIComponent(browserId)}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load reports.");
      }
      setReports(data.reports || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  }

  async function deleteReport(reportId: string) {
    if (!window.confirm("Delete this saved report?")) return;
    try {
      setDeletingId(reportId);
      const response = await fetch("/api/reports", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ browserId: getBrowserId(), reportId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete report.");
      }
      setReports((prev) => prev.filter((r) => r._id !== reportId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete report.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader active="history" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-6 sm:py-14">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
              Browser-scoped archive
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              Saved reports
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadReports}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--foreground)] transition hover:border-[var(--foreground)]/40"
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <Link
              href="/analyze"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--foreground)] px-4 py-2 text-xs font-medium text-[var(--background)]"
            >
              New audit <ArrowRight size={13} />
            </Link>
          </div>
        </header>

        {loading && (
          <p className="text-sm text-[var(--muted)]">Loading saved reports…</p>
        )}

        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {!loading && !error && reports.length === 0 && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <p className="text-sm font-medium">No saved reports yet</p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Run an audit and generate a share link to keep snapshots here.
            </p>
            <Link
              href="/analyze"
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-[var(--foreground)] px-4 py-2 text-xs font-medium text-[var(--background)]"
            >
              Open calculator <ArrowRight size={13} />
            </Link>
          </div>
        )}

        {!loading && reports.length > 0 && (
          <div className="space-y-3">
            {reports.map((report) => (
              <article
                key={report._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div>
                  <p className="font-mono text-xs text-[var(--muted)]">
                    {new Date(report.createdAt).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    · {report.workloads.length} line
                    {report.workloads.length === 1 ? "" : "s"}
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    {report.workloads
                      .map((w) => w.workload.model)
                      .filter(Boolean)
                      .slice(0, 3)
                      .join(", ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-xs text-[var(--muted)]">
                      {formatUsd(report.totals.currentCost)} →{" "}
                      {formatUsd(report.totals.optimizedCost)}/mo
                    </p>
                    <p className="text-sm font-semibold text-[var(--accent)]">
                      Save {formatUsd(report.totals.annualSavings)}/yr
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/history/${report._id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--foreground)]/40"
                    >
                      Open <ExternalLink size={12} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteReport(report._id)}
                      disabled={deletingId === report._id}
                      aria-label="Delete saved report"
                      className="inline-flex items-center justify-center rounded-md border border-[var(--border)] p-1.5 text-[var(--muted)] transition hover:border-red-500/40 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
