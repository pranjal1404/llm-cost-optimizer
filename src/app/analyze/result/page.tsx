"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import {
  ArrowLeft,
  Bell,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  PhoneCall,
  Share2,
} from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import LeverChart from "@/components/LeverChart";
import {
  aggregateTotals,
  calculateCost,
  calculateLeverBreakdown,
  type AggregateTotals,
  type LeverBreakdown,
  type Workload,
} from "@/lib/costEngine";
import {
  getRecommendations,
  type ModelRecommendation,
} from "@/lib/recommendations";
import { pricing } from "@/lib/pricing";
import { formatQualityLabel } from "@/lib/modelSuitability";

type WorkloadResult = {
  workload: Workload;
  result: ReturnType<typeof calculateCost>;
  levers: LeverBreakdown;
  recommendations: ModelRecommendation[];
};

type SavedWorkload = Workload & {
  mode?: "basic" | "advanced";
};

function prepareWorkload(workload: SavedWorkload): Workload {
  const modelPricing = pricing[workload.model];
  if (!modelPricing) {
    throw new Error(`Pricing unavailable for model: ${workload.model}`);
  }

  if (workload.mode !== "advanced") {
    return {
      ...workload,
      cacheWritePercent: "0",
      cacheDuration: "5m",
      cacheStorageHours: "0",
      cacheStorageTokens: "0",
      peakPercent: "0",
    };
  }

  return {
    ...workload,
    cacheWritePercent:
      modelPricing.cacheWrite5m !== undefined &&
      modelPricing.cacheWrite1h !== undefined
        ? workload.cacheWritePercent ?? "0"
        : "0",
    cacheStorageHours:
      modelPricing.cacheStoragePerMillionTokensPerHour !== undefined
        ? workload.cacheStorageHours ?? "0"
        : "0",
    cacheStorageTokens:
      modelPricing.cacheStoragePerMillionTokensPerHour !== undefined
        ? workload.cacheStorageTokens ?? "0"
        : "0",
    peakPercent:
      modelPricing.peak !== undefined ? workload.peakPercent ?? "0" : "0",
  };
}

function getBrowserId(): string {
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
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

const SPEND_BANDS = [
  "",
  "Under $500",
  "$500 - $2,000",
  "$2,000 - $10,000",
  "$10,000 - $50,000",
  "$50,000+",
];

export default function ResultPage() {
  const [results, setResults] = useState<WorkloadResult[]>([]);
  const [totals, setTotals] = useState<AggregateTotals | null>(null);
  const [error, setError] = useState("");

  const [saving, setSaving] = useState(false);
  const [reportId, setReportId] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [copied, setCopied] = useState(false);

  // Lead / email capture (shown strictly AFTER results)
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailMessage, setEmailMessage] = useState("");
  const [emailError, setEmailError] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem("tokentally-workloads");
        if (!saved) {
          setError("No saved workloads found. Enter your workload first.");
          return;
        }

        const savedWorkloads: SavedWorkload[] = JSON.parse(saved);
        if (!Array.isArray(savedWorkloads) || savedWorkloads.length === 0) {
          setError("No valid workloads found. Enter your workload first.");
          return;
        }

        const computed: WorkloadResult[] = savedWorkloads.map((sw) => {
          const workload = prepareWorkload(sw);
          const result = calculateCost(workload);
          const levers = calculateLeverBreakdown(workload);
          const recommendations = getRecommendations(workload, 3);
          return { workload, result, levers, recommendations };
        });

        setResults(computed);
        setTotals(aggregateTotals(computed.map((item) => item.levers)));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not calculate costs."
        );
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  async function ensureSavedReport(): Promise<{
    reportId: string;
    shareUrl: string;
  } | null> {
    if (reportId && shareUrl) {
      return { reportId, shareUrl };
    }

    setSaving(true);
    setSaveMessage("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          browserId: getBrowserId(),
          workloads: results.map((r) => r.workload),
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save report.");
      }

      setReportId(data.reportId);
      setShareUrl(data.shareUrl);
      setSaveMessage("Report saved. Public link ready (email & company stripped).");
      return { reportId: data.reportId, shareUrl: data.shareUrl };
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : "Failed to save report."
      );
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyShareLink() {
    const saved = await ensureSavedReport();
    if (!saved) return;
    try {
      await navigator.clipboard.writeText(saved.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setSaveMessage("Link ready — copy it manually from the box below.");
    }
  }

  async function handleLeadSubmit(e: React.FormEvent, alertOptIn = false) {
    e.preventDefault();
    setEmailMessage("");
    setEmailError(false);

    if (!email.trim()) {
      setEmailError(true);
      setEmailMessage("Please enter a valid email address.");
      return;
    }

    setSendingEmail(true);
    try {
      const saved = await ensureSavedReport();
      if (!saved) {
        setEmailError(true);
        setEmailMessage("Could not save the report before emailing. Please retry.");
        return;
      }

      const response = await fetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          company: company.trim(),
          role: role.trim(),
          monthlySpendBand,
          alertOptIn,
          reportId: saved.reportId,
          shareUrl: saved.shareUrl,
        }),
      });

      const data = await response.json();
      if (!response.ok && !data.leadSaved) {
        setEmailError(true);
        setEmailMessage(data.message || "Unable to send report.");
        return;
      }

      setEmailError(!response.ok);
      setEmailMessage(
        data.message ||
          (alertOptIn
            ? "You're subscribed to price-drop alerts for your stack."
            : "Report link emailed successfully.")
      );
    } catch {
      setEmailError(true);
      setEmailMessage("Network error sending report. Please try again.");
    } finally {
      setSendingEmail(false);
    }
  }

  function handleDownloadPdf() {
    if (!totals) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("TokenTally — LLM Cost Audit", 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated ${new Date().toLocaleDateString("en-US")}`, 14, 27);

    doc.setFontSize(12);
    doc.text(`Current monthly spend: ${formatUsd(totals.currentCost)}`, 14, 40);
    doc.text(`Optimized monthly spend: ${formatUsd(totals.optimizedCost)}`, 14, 48);
    doc.text(`Estimated monthly savings: ${formatUsd(totals.savings)}`, 14, 56);
    doc.text(`Estimated annual savings: ${formatUsd(totals.annualSavings)}`, 14, 64);

    let y = 80;
    results.forEach((item, i) => {
      if (y > 260) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(11);
      doc.text(
        `Line ${i + 1}: ${item.workload.model} (${item.workload.task})`,
        14,
        y
      );
      y += 6;
      doc.setFontSize(9);
      doc.text(
        `${formatUsd(item.levers.baselineCost)} -> ${formatUsd(
          item.levers.selfServeOptimizedCost
        )} / mo | Save ${formatUsd(item.levers.totalSelfServeSavings)}`,
        14,
        y
      );
      y += 6;
      const lines = doc.splitTextToSize(item.levers.reason, 180);
      doc.text(lines, 14, y);
      y += lines.length * 5 + 6;
    });

    doc.save("tokentally-llm-cost-audit.pdf");
  }

  const isHighSavings = (totals?.savings ?? 0) >= 1000;
  const isAlreadyLean = (totals?.savings ?? 0) < 50;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader active="analyze" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/analyze"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--foreground)]"
          >
            <ArrowLeft size={14} /> Edit workload inputs
          </Link>

          {results.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition hover:border-[var(--foreground)]/40 disabled:opacity-60"
              >
                {copied ? <Check size={13} className="text-[var(--accent)]" /> : <Share2 size={13} />}
                {copied ? "Share link copied" : saving ? "Saving…" : "Create share link"}
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] transition hover:border-[var(--foreground)]/40"
              >
                <Download size={13} /> PDF
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-6 text-sm">
            <p className="font-medium text-red-700 dark:text-red-300">{error}</p>
            <Link
              href="/analyze"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium underline"
            >
              Return to calculator
            </Link>
          </div>
        )}

        {totals && results.length > 0 && (
          <>
            {/* Header */}
            <header className="border-b border-[var(--border)] pb-8">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                Step 2 of 2 · Deterministic cost audit
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                {isAlreadyLean
                  ? "Your setup is already efficient."
                  : `You could save ${formatUsd(totals.annualSavings)} a year.`}
              </h1>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {isAlreadyLean
                  ? "Self-serve savings are under $50/month. We don't invent savings — check below for price-drop alerts instead."
                  : `${totals.savingsPercentage.toFixed(1)}% lower spend via ordered, non-overlapping levers before any negotiated Meterline discount.`}
              </p>
            </header>

            {shareUrl && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-xs">
                <div className="min-w-0">
                  <span className="font-medium text-[var(--accent)]">
                    Public share link (email &amp; company stripped):{" "}
                  </span>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="break-all font-mono underline"
                  >
                    {shareUrl}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(shareUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--accent-border)] bg-[var(--surface)] px-2.5 py-1 font-medium text-[var(--foreground)]"
                >
                  <Copy size={12} /> Copy
                </button>
              </div>
            )}

            {saveMessage && !shareUrl && (
              <p className="mt-4 text-xs text-[var(--muted)]">{saveMessage}</p>
            )}

            {/* Headline KPI ledger */}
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
                <p className="text-xs text-[var(--muted)]">Annual savings</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
                  {formatUsd(totals.annualSavings)}
                </p>
              </div>
            </section>

            {/* Conditional Meterline Banner (>$1,000/month) */}
            {isHighSavings && (
              <section className="mt-6 flex flex-col justify-between gap-4 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    High-savings workload · $1,000+/mo detected
                  </p>
                  <h2 className="mt-1.5 text-lg font-semibold">
                    Unlock another {formatUsd(totals.meterlineDiscountSavings)}/mo with Meterline committed capacity
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Assumes Meterline&apos;s flat 20% discount off list price on your remaining{" "}
                    <span className="font-mono tabular-nums">
                      {formatUsd(totals.optimizedCost)}/mo
                    </span>{" "}
                    spend — bringing your total down to{" "}
                    <span className="font-mono font-semibold tabular-nums text-[var(--foreground)]">
                      {formatUsd(totals.withMeterlineCost)}/mo
                    </span>
                    .
                  </p>
                </div>
                <a
                  href="#save-report"
                  className="inline-flex shrink-0 items-center gap-2 rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                >
                  <PhoneCall size={15} />
                  Request a call
                </a>
              </section>
            )}

            {/* Honest low-savings callout (<$50/month) */}
            {isAlreadyLean && (
              <section className="mt-6 flex flex-col justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                    Honest assessment
                  </p>
                  <h2 className="mt-1 text-base font-semibold">
                    Switching models today isn&apos;t worth the engineering churn.
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Your estimated savings are {formatUsd(totals.savings)}/month. Drop your email below and we&apos;ll ping you when providers cut prices for your stack.
                  </p>
                </div>
                <a
                  href="#save-report"
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--foreground)]"
                >
                  <Bell size={14} /> Price-drop alerts
                </a>
              </section>
            )}

            {/* Lever Contribution Chart */}
            <section className="mt-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">
                    Savings by lever (no double-counting)
                  </h2>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Applied in strict order: 1. Model downgrade → 2. Prompt caching (on target model) → 3. Batch pricing → 4. Easy-tier routing.
                  </p>
                </div>
                <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-[11px] text-[var(--muted)]">
                  +20% Meterline add-on: {formatUsd(totals.meterlineDiscountSavings)}/mo
                </span>
              </div>

              <LeverChart
                data={{
                  downgradeSavings: totals.downgradeSavings,
                  cachingSavings: totals.cachingSavings,
                  batchSavings: totals.batchSavings,
                  routingSavings: totals.routingSavings,
                }}
              />
            </section>

            {/* Per-line breakdown */}
            <section className="mt-10">
              <h2 className="text-lg font-semibold">Line-by-line breakdown</h2>
              <div className="mt-4 space-y-5">
                {results.map((item, idx) => {
                  const { workload, levers, recommendations } = item;
                  return (
                    <article
                      key={idx}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
                        <div>
                          <p className="font-mono text-xs text-[var(--muted)]">
                            Line {idx + 1} · {workload.provider} · {workload.task}
                          </p>
                          <h3 className="mt-1 text-lg font-semibold">
                            {workload.name ? `${workload.name} — ` : ""}
                            {workload.model}
                            {levers.targetModel !== workload.model && (
                              <span className="font-normal text-[var(--muted)]">
                                {" "}
                                → <span className="font-semibold text-[var(--accent)]">{levers.targetModel}</span>
                              </span>
                            )}
                          </h3>
                          <p className="mt-1 text-xs text-[var(--muted)]">
                            {Number(workload.requests).toLocaleString()} req/mo ·{" "}
                            {Number(workload.inputTokens).toLocaleString()} in /{" "}
                            {Number(workload.outputTokens).toLocaleString()} out tokens ·{" "}
                            {formatQualityLabel(workload.quality)}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <p className="text-xs text-[var(--muted)]">
                            {formatUsd(levers.baselineCost)} →{" "}
                            {formatUsd(levers.selfServeOptimizedCost)}
                          </p>
                          <p className="mt-1 text-lg font-semibold text-[var(--accent)]">
                            Save {formatUsd(levers.totalSelfServeSavings)}/mo
                          </p>
                        </div>
                      </div>

                      <p className="mt-4 text-sm leading-6 text-[var(--foreground)]">
                        {levers.reason}
                      </p>

                      {levers.routingSavings > 0 && (
                        <p className="mt-2 rounded bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--muted)]">
                          <strong className="font-medium text-[var(--foreground)]">
                            Routing assumption:
                          </strong>{" "}
                          {levers.routingRationale} (Simulated route target:{" "}
                          <span className="font-mono">{levers.routingModel}</span>, saving{" "}
                          <span className="font-mono tabular-nums">
                            {formatUsd(levers.routingSavings)}/mo
                          </span>
                          .)
                        </p>
                      )}

                      {/* Top 3 model alternatives comparison */}
                      {recommendations.length > 0 && (
                        <div className="mt-5">
                          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Top {Math.min(3, recommendations.length)} model alternatives
                          </h4>
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                              <thead>
                                <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                                  <th className="py-2 pr-4 font-medium">Model</th>
                                  <th className="py-2 pr-4 font-medium">Quality tier</th>
                                  <th className="py-2 pr-4 text-right font-medium">Est. monthly</th>
                                  <th className="py-2 pr-4 text-right font-medium">Savings</th>
                                  <th className="py-2 font-medium">Trade-off</th>
                                </tr>
                              </thead>
                              <tbody>
                                {recommendations.map((rec) => (
                                  <tr
                                    key={rec.model}
                                    className="border-b border-[var(--border)] last:border-0"
                                  >
                                    <td className="py-3 pr-4">
                                      <div className="font-mono font-medium text-[var(--foreground)]">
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
                                      {rec.tier}
                                    </td>
                                    <td className="py-3 pr-4 text-right font-mono tabular-nums">
                                      {formatUsd(rec.estimatedMonthlyCost)}
                                    </td>
                                    <td className="py-3 pr-4 text-right font-mono font-medium tabular-nums text-[var(--accent)]">
                                      {formatUsd(rec.monthlySavings)} (
                                      {rec.savingsPercentage.toFixed(0)}%)
                                    </td>
                                    <td className="py-3 text-[var(--muted)]">
                                      {rec.tradeOff}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Lead capture / Save & Email */}
            <section
              id="save-report"
              className="mt-12 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
            >
              <div className="max-w-xl">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  {isAlreadyLean ? <Bell size={18} /> : <Mail size={18} />}
                  {isAlreadyLean
                    ? "Tell me when prices drop for my stack"
                    : isHighSavings
                    ? "Email this report & book a Meterline review"
                    : "Save & email this report"}
                </h2>
                <p className="mt-1.5 text-sm text-[var(--muted)]">
                  We send a permanent link to your audit. Optional company context helps Meterline tailor committed-capacity pricing — never shown on your public link.
                </p>
              </div>

              <form
                onSubmit={(e) => handleLeadSubmit(e, isAlreadyLean)}
                className="mt-6 grid gap-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label htmlFor="lead-email" className="block text-xs font-medium">
                    Work email *
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    maxLength={254}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--foreground)]"
                  />
                </div>

                <div>
                  <label htmlFor="lead-company" className="block text-xs font-medium">
                    Company (optional)
                  </label>
                  <input
                    id="lead-company"
                    type="text"
                    maxLength={120}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Acme Corp"
                    className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--foreground)]"
                  />
                </div>

                <div>
                  <label htmlFor="lead-role" className="block text-xs font-medium">
                    Role (optional)
                  </label>
                  <input
                    id="lead-role"
                    type="text"
                    maxLength={80}
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="CTO, Staff Engineer, Founder"
                    className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--foreground)]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="lead-band" className="block text-xs font-medium">
                    Monthly LLM spend band (optional)
                  </label>
                  <select
                    id="lead-band"
                    value={monthlySpendBand}
                    onChange={(e) => setMonthlySpendBand(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm outline-none focus:border-[var(--foreground)]"
                  >
                    <option value="">Prefer not to say</option>
                    {SPEND_BANDS.filter(Boolean).map((band) => (
                      <option key={band} value={band}>
                        {band}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={sendingEmail || saving}
                    className="inline-flex items-center gap-2 rounded-md bg-[var(--foreground)] px-5 py-2.5 text-sm font-medium text-[var(--background)] transition hover:opacity-90 disabled:opacity-60"
                  >
                    {sendingEmail
                      ? "Sending…"
                      : isAlreadyLean
                      ? "Notify me on price drops"
                      : "Email report link"}
                  </button>
                  <span className="text-[11px] text-[var(--muted)]">
                    Rate-limited per IP · No spam · Public URLs strip PII
                  </span>
                </div>

                {emailMessage && (
                  <p
                    role={emailError ? "alert" : "status"}
                    className={`sm:col-span-2 rounded-md border px-3 py-2 text-xs ${
                      emailError
                        ? "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300"
                        : "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--foreground)]"
                    }`}
                  >
                    {emailMessage}
                  </p>
                )}
              </form>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
