
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  FolderOpen,
  FileText,
  Trash2,
  ExternalLink,
  CalendarDays,
  Layers3,
  TrendingDown,
  AlertCircle,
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

export default function HistoryPage() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading reports."
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteReport(reportId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this saved report?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(reportId);

      const browserId = getBrowserId();

      const response = await fetch("/api/reports", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          browserId,
          reportId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete report.");
      }

      setReports((previousReports) =>
        previousReports.filter((report) => report._id !== reportId)
      );
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to delete report."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function copyReportId(reportId: string) {
    try {
      await navigator.clipboard.writeText(reportId);
      setCopiedId(reportId);

      window.setTimeout(() => {
        setCopiedId((current) =>
          current === reportId ? null : current
        );
      }, 2000);
    } catch {
      alert("Unable to copy report ID. Please copy it manually.");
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

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-white text-zinc-950 transition-colors duration-200 dark:bg-[#09090b] dark:text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-zinc-500 transition hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400"
          >
            <ArrowLeft size={16} />
            Back to home
          </Link>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-400/5 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                <FolderOpen size={14} />
                REPORT MANAGEMENT
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Saved Reports
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-400 sm:text-base">
                View, manage and revisit your previously saved AI cost
                analyses in one place.
              </p>
            </div>

            <button
              onClick={loadReports}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm transition hover:border-emerald-400/50 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-[#141417] dark:text-zinc-200 dark:hover:border-emerald-400/30 dark:hover:bg-[#18181b] sm:self-auto"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-12 text-center shadow-sm dark:border-white/10 dark:bg-[#111114]">
            <RefreshCw
              size={28}
              className="mx-auto animate-spin text-emerald-500 dark:text-emerald-400"
            />
            <p className="mt-4 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Loading your saved reports...
            </p>
          </div>
        ) : error ? (
          /* Error */
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/20">
            <AlertCircle
              size={30}
              className="mx-auto text-red-600 dark:text-red-400"
            />
            <h2 className="mt-4 text-lg font-semibold text-red-800 dark:text-red-300">
              Unable to load reports
            </h2>
            <p className="mt-2 text-sm text-red-700 dark:text-red-400">
              {error}
            </p>

            <button
              onClick={loadReports}
              className="mt-5 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-emerald-300"
            >
              Try again
            </button>
          </div>
        ) : reports.length === 0 ? (
          /* Empty state */
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-6 py-20 text-center shadow-sm dark:border-white/10 dark:bg-[#111114]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-600 dark:text-emerald-400">
              <FolderOpen size={32} />
            </div>

            <h2 className="mt-6 text-xl font-bold">
              No saved reports yet
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-500 dark:text-zinc-400">
              Your saved cost analyses will appear here. Run an analysis
              and save your report to access it whenever you need it.
            </p>

            <Link
              href="/analyze"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-black shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-300"
            >
              Start analyzing
              <ExternalLink size={16} />
            </Link>
          </div>
        ) : (
          <>
            {/* Report count */}
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Showing{" "}
                <span className="font-semibold text-zinc-950 dark:text-white">
                  {reports.length}
                </span>{" "}
                saved {reports.length === 1 ? "report" : "reports"}
              </p>
            </div>

            {/* Report cards */}
            <div className="space-y-5">
              {reports.map((report) => (
                <div
                  key={report._id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-400/50 hover:shadow-md dark:border-white/10 dark:bg-[#141417] dark:hover:border-emerald-400/30 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-center">
                    {/* Report information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <CalendarDays size={14} />
                        {formatDate(report.createdAt)}
                      </div>

                      <h2 className="mt-3 flex items-center gap-2 text-lg font-bold">
                        <FileText
                          size={19}
                          className="text-emerald-500 dark:text-emerald-400"
                        />
                        Cost Analysis Report
                      </h2>

                      {/* Report ID */}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                          Report ID:
                        </span>

                        <code className="break-all rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-700 dark:border-white/10 dark:bg-[#18181b] dark:text-zinc-300">
                          {report._id}
                        </code>

                        <button
                          type="button"
                          onClick={() => copyReportId(report._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:border-emerald-400/50 hover:text-emerald-600 dark:border-white/10 dark:text-zinc-300 dark:hover:text-emerald-400"
                        >
                          {copiedId === report._id ? (
                            <>
                              <Check size={13} />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={13} />
                              Copy ID
                            </>
                          )}
                        </button>
                      </div>

                      <div className="mt-2 flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                        <Layers3 size={15} />
                        {report.workloads?.length || 0}{" "}
                        {report.workloads?.length === 1
                          ? "workload"
                          : "workloads"}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {report.workloads?.map((item, index) => (
                          <span
                            key={index}
                            className="max-w-full truncate rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:border-white/10 dark:bg-[#18181b] dark:text-zinc-300"
                          >
                            {item.workload?.model ||
                              item.workload?.name ||
                              "AI workload"}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Cost summary */}
                    <div className="grid grid-cols-2 gap-x-8 gap-y-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/5 dark:bg-[#18181b] sm:min-w-[340px] sm:p-5">
                      <div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          Current monthly cost
                        </p>
                        <p className="mt-1.5 text-lg font-bold">
                          {formatCurrency(report.totals?.currentCost)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          Optimized monthly cost
                        </p>
                        <p className="mt-1.5 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(report.totals?.optimizedCost)}
                        </p>
                      </div>

                      <div className="col-span-2 border-t border-zinc-200 pt-4 dark:border-white/10">
                        <p className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <TrendingDown size={14} />
                          Monthly savings
                        </p>

                        <p
                          className={`mt-1.5 text-xl font-bold ${
                            (report.totals?.savings ?? 0) >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {formatCurrency(report.totals?.savings)}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-row gap-3 xl:w-36 xl:flex-col">
                      <Link
                        href={`/history/${report._id}`}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-400 px-4 py-2.5 text-center text-sm font-semibold text-black transition hover:bg-emerald-300"
                      >
                        <FileText size={16} />
                        View report
                      </Link>

                      <button
                        onClick={() => deleteReport(report._id)}
                        disabled={deletingId === report._id}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        <Trash2 size={16} />
                        {deletingId === report._id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
