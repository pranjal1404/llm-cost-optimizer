
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { calculateCost, Workload } from "@/lib/costEngine";
import {
  getRecommendations,
  ModelRecommendation,
} from "@/lib/recommendations";
import { pricing } from "@/lib/pricing";

type WorkloadResult = {
  workload: Workload;
  result: ReturnType<typeof calculateCost>;
  recommendations: ModelRecommendation[];
};

type SavedWorkload = Workload & {
  mode?: "basic" | "advanced";
  cacheWritePercent?: string;
  cacheDuration?: "5m" | "1h";
  cacheStorageHours?: string;
  cacheStorageTokens?: string;
  peakPercent?: string;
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
      modelPricing.peak !== undefined
        ? workload.peakPercent ?? "0"
        : "0",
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

export default function ResultPage() {
  const [results, setResults] = useState<WorkloadResult[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [reportId, setReportId] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const [email, setEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailMessage, setEmailMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadResults() {
      // Defer state updates until after the effect has completed.
      await Promise.resolve();

      if (cancelled) return;

      try {
        const saved = localStorage.getItem("tokentally-workloads");

        if (!saved) {
          setError("No saved workloads found. Please enter your workload first.");
          return;
        }

        const savedWorkloads: SavedWorkload[] = JSON.parse(saved);

        if (!Array.isArray(savedWorkloads) || savedWorkloads.length === 0) {
          setError("No valid workloads found. Please enter your workload first.");
          return;
        }

        const calculatedResults = savedWorkloads.map((savedWorkload) => {
          const workload = prepareWorkload(savedWorkload);

          return {
            workload,
            result: calculateCost(workload),
            recommendations: getRecommendations(workload, 3),
          };
        });

        localStorage.setItem(
          "tokentally-workloads",
          JSON.stringify(calculatedResults.map((item) => item.workload))
        );

        if (!cancelled) {
          setResults(calculatedResults);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to calculate costs."
          );
        }
      }
    }

    void loadResults();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSaveReport() {
    if (results.length === 0 || saving || reportId) return;

    setSaving(true);
    setSaveMessage("");
    setCopyMessage("");

    try {
      const browserId = getBrowserId();

      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          browserId,
          workloads: results.map((item) => item.workload),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save report.");
      }

      if (!data.reportId || !data.shareUrl) {
        throw new Error("Report saved, but the share link was not returned.");
      }

      setReportId(data.reportId);
      setShareUrl(data.shareUrl);

      const savedReportIds = JSON.parse(
        localStorage.getItem("llm-cost-saved-report-ids") || "[]"
      ) as string[];

      if (!savedReportIds.includes(data.reportId)) {
        savedReportIds.push(data.reportId);

        localStorage.setItem(
          "llm-cost-saved-report-ids",
          JSON.stringify(savedReportIds)
        );
      }

      setSaveMessage("Report saved successfully!");
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyShareLink() {
    if (!shareUrl) return;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyMessage("Share link copied!");
    } catch {
      setCopyMessage("Unable to copy link. Please copy it manually.");
    }
  }

  async function handleSendEmail() {
    if (!reportId) {
      setEmailMessage("Please save your report first.");
      return;
    }

    if (!email.trim()) {
      setEmailMessage("Please enter your email address.");
      return;
    }

    setSendingEmail(true);
    setEmailMessage("");

    try {
      const response = await fetch("/api/send-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          reportId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send email.");
      }

      setEmailMessage("Report emailed successfully! Check your inbox.");
    } catch (err) {
      setEmailMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSendingEmail(false);
    }
  }

  function handleDownloadPDF() {
    if (results.length === 0 || !reportId) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 18;
    const contentWidth = pageWidth - margin * 2;
    let y = 20;

    const addText = (
      value: string,
      options?: {
        size?: number;
        bold?: boolean;
        color?: [number, number, number];
        gap?: number;
      }
    ) => {
      const size = options?.size ?? 10;
      const color = options?.color ?? [55, 65, 81];
      const gap = options?.gap ?? 5;

      doc.setFont("helvetica", options?.bold ? "bold" : "normal");
      doc.setFontSize(size);
      doc.setTextColor(...color);

      const lines = doc.splitTextToSize(value, contentWidth);
      const lineHeight = size * 0.45;

      if (y + lines.length * lineHeight + gap > pageHeight - margin) {
        doc.addPage();
        y = 20;
      }

      doc.text(lines, margin, y);
      y += lines.length * lineHeight + gap;
    };

    const addSection = (heading: string) => {
      y += 4;

      if (y + 14 > pageHeight - margin) {
        doc.addPage();
        y = 20;
      }

      doc.setFillColor(16, 185, 129);
      doc.roundedRect(margin, y - 5, contentWidth, 10, 2, 2, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text(heading, margin + 4, y + 1.5);

      y += 14;
    };

    const addDivider = () => {
      doc.setDrawColor(220, 220, 220);
      doc.line(margin, y, pageWidth - margin, y);
      y += 7;
    };

    doc.setFillColor(9, 9, 11);
    doc.rect(0, 0, pageWidth, 43, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(21);
    doc.setTextColor(255, 255, 255);
    doc.text("LLM Cost Analysis Report", margin, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(190, 190, 200);
    doc.text(
      `Generated on ${new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })}`,
      margin,
      30
    );

    y = 55;

    addText("Executive Summary", {
      size: 15,
      bold: true,
      color: [20, 20, 25],
      gap: 8,
    });

    addText(`Total workloads analyzed: ${results.length}`, {
      size: 10,
      bold: true,
    });

    addSection("Overall Cost Summary");

    const summaryRows = [
      ["Current monthly cost", `$${totalCurrentCost.toFixed(2)}`],
      ["Optimized monthly cost", `$${totalOptimizedCost.toFixed(2)}`],
      ["Monthly pricing savings", `$${totalSavings.toFixed(2)}`],
      ["Annual pricing savings", `$${(totalSavings * 12).toFixed(2)}`],
      ["Estimated cost reduction", `${savingsPercentage.toFixed(1)}%`],
      [
        "Additional model-switching savings",
        `$${totalPotentialSwitchingSavings.toFixed(2)}/month`,
      ],
    ];

    summaryRows.forEach(([label, value]) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(75, 85, 99);
      doc.text(label, margin + 2, y);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(20, 20, 25);
      doc.text(value, pageWidth - margin - 2, y, { align: "right" });

      y += 8;
    });

    y += 3;
    addDivider();

    addText(
      "Model-switching savings are separate from pricing optimization savings and are not included in the optimized monthly cost.",
      {
        size: 9,
        color: [90, 90, 90],
        gap: 8,
      }
    );

    results.forEach(({ workload, result, recommendations }, index) => {
      addSection(`Workload ${index + 1}`);

      addText(`Model: ${workload.model}`, {
        size: 12,
        bold: true,
        color: [20, 20, 25],
      });

      addText(`Provider: ${workload.provider}`);
      addText(`Task: ${workload.task}`);
      addText(`Quality requirement: ${workload.quality}`);

      addDivider();

      addText("Workload Cost Breakdown", {
        size: 10,
        bold: true,
        color: [20, 20, 25],
      });

      addText(`Current monthly cost: $${result.currentCost.toFixed(2)}`);
      addText(`Optimized monthly cost: $${result.optimizedCost.toFixed(2)}`);
      addText(`Monthly savings: $${result.savings.toFixed(2)}`);
      addText(`Annual savings: $${(result.savings * 12).toFixed(2)}`);

      y += 3;

      addText("Suitable Cheaper Alternatives", {
        size: 11,
        bold: true,
        color: [20, 20, 25],
      });

      if (recommendations.length === 0) {
        addText(
          "No cheaper alternatives passed the current suitability filters.",
          { size: 9 }
        );
      } else {
        recommendations.forEach((recommendation, recommendationIndex) => {
          addText(
            `${recommendationIndex + 1}. ${recommendation.model} (${recommendation.provider})`,
            {
              size: 10,
              bold: true,
              color: [5, 120, 80],
              gap: 4,
            }
          );

          addText(
            `Estimated monthly cost: $${recommendation.estimatedMonthlyCost.toFixed(2)}`
          );

          addText(
            `Potential monthly savings: $${recommendation.monthlySavings.toFixed(2)}`
          );

          addText(
            `Potential annual savings: $${(recommendation.monthlySavings * 12).toFixed(2)}`
          );

          addText(
            `Estimated cheaper by: ${recommendation.savingsPercentage.toFixed(1)}%`
          );

          addText(`Compatibility note: ${recommendation.qualityNote}`, {
            size: 9,
            color: [100, 100, 100],
          });

          addText(`Official pricing source: ${recommendation.source}`, {
            size: 8,
            color: [30, 90, 160],
            gap: 7,
          });
        });
      }

      addDivider();
    });

    addSection("Important Notes");

    addText(
      "All figures are estimates based on the workload information and pricing data currently configured in this application. Actual costs may vary based on provider pricing changes, usage patterns, caching behavior, batch eligibility, and other charges."
    );

    addText(
      "Cheaper model recommendations are preliminary compatibility suggestions. Validate output quality, latency, reliability, and actual costs before switching models."
    );

    const totalPages = doc.getNumberOfPages();

    for (let page = 1; page <= totalPages; page++) {
      doc.setPage(page);

      doc.setDrawColor(220, 220, 220);
      doc.line(
        margin,
        pageHeight - 13,
        pageWidth - margin,
        pageHeight - 13
      );

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(130, 130, 130);

      doc.text(
        `LLM Cost Analysis | Page ${page} of ${totalPages}`,
        pageWidth / 2,
        pageHeight - 7,
        { align: "center" }
      );
    }

    doc.save("llm-cost-analysis-report.pdf");
  }

  const totalCurrentCost = results.reduce(
    (total, item) => total + item.result.currentCost,
    0
  );

  const totalOptimizedCost = results.reduce(
    (total, item) => total + item.result.optimizedCost,
    0
  );

  const totalSavings = results.reduce(
    (total, item) => total + item.result.savings,
    0
  );

  const savingsPercentage =
    totalCurrentCost > 0 ? (totalSavings / totalCurrentCost) * 100 : 0;

  const totalPotentialSwitchingSavings = results.reduce(
    (total, item) =>
      total + (item.recommendations[0]?.monthlySavings ?? 0),
    0
  );

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-16 text-zinc-950 transition-colors duration-200 dark:bg-[#09090b] dark:text-white">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/analyze"
          className="text-sm text-emerald-600 transition hover:text-emerald-500 dark:text-emerald-400"
        >
          ← Back to analyzer
        </Link>

        <h1 className="mt-8 text-4xl font-bold">Your cost analysis</h1>

        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Monthly cost analysis across all your AI workloads
        </p>

        {error && (
          <p className="mt-8 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        {results.length > 0 && (
          <>
            <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#18181b] dark:shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    Save your cost analysis
                  </h2>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Store this report securely in your database.
                  </p>
                </div>

                <button
                  onClick={handleSaveReport}
                  disabled={saving || Boolean(reportId)}
                  className="rounded-lg bg-emerald-500 px-5 py-3 font-semibold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : reportId
                      ? "Report saved"
                      : "Save report"}
                </button>
              </div>

              {saveMessage && (
                <p
                  className={`mt-4 text-sm ${
                    reportId
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {saveMessage}
                </p>
              )}

              {reportId && (
                <div className="mt-5 rounded-xl border border-emerald-400/30 bg-emerald-50 p-4 dark:border-emerald-400/20 dark:bg-emerald-400/5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                        <span className="mr-2">✓</span>
                        Your report is safely saved!
                      </p>

                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        Your report has been stored in the database. You can
                        now download a PDF copy.
                      </p>
                    </div>

                    <button
                      onClick={handleDownloadPDF}
                      className="rounded-lg border border-emerald-500 bg-white px-5 py-3 font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-400/30 dark:bg-zinc-900 dark:text-emerald-400 dark:hover:bg-zinc-800"
                    >
                      ↓ Download PDF
                    </button>
                  </div>

                  <p className="mt-3 break-all text-xs text-zinc-500">
                    Report ID: {reportId}
                  </p>

                  {shareUrl && (
                    <div className="mt-5 border-t border-emerald-400/20 pt-4">
                      <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Public share link
                      </p>

                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 block break-all text-sm text-emerald-600 underline decoration-emerald-500/50 underline-offset-4 transition hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
                      >
                        {shareUrl}
                      </a>

                      <button
                        onClick={handleCopyShareLink}
                        className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
                      >
                        Copy share link
                      </button>

                      {copyMessage && (
                        <p className="mt-2 text-sm text-emerald-600 dark:text-emerald-400">
                          {copyMessage}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-6 border-t border-zinc-200 pt-5 dark:border-white/10">
                <h3 className="font-semibold">Email your report</h3>

                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Receive your saved cost analysis directly in your inbox.
                </p>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 dark:border-white/10 dark:bg-[#09090b] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-emerald-400"
                  />

                  <button
                    onClick={handleSendEmail}
                    disabled={!reportId || sendingEmail}
                    className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sendingEmail ? "Sending..." : "Email report"}
                  </button>
                </div>

                {emailMessage && (
                  <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-400">
                    {emailMessage}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#18181b] dark:shadow-none">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Current monthly cost
                </p>
                <p className="mt-3 text-3xl font-bold">
                  ${totalCurrentCost.toFixed(2)}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-50 p-6 dark:border-emerald-400/20 dark:bg-emerald-400/5">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Optimized monthly cost
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                  ${totalOptimizedCost.toFixed(2)}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#18181b] dark:shadow-none">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Monthly savings from pricing optimizations
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                  ${totalSavings.toFixed(2)}
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#18181b] dark:shadow-none">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Annual savings from pricing optimizations
                </p>
                <p className="mt-3 text-3xl font-bold">
                  ${(totalSavings * 12).toFixed(2)}
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  {savingsPercentage.toFixed(1)}% estimated reduction
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-blue-400/30 bg-blue-50 p-5 dark:border-blue-400/20 dark:bg-blue-400/5">
              <h2 className="font-semibold text-blue-700 dark:text-blue-200">
                Potential additional savings from switching models
              </h2>
              <p className="mt-2 text-2xl font-bold text-zinc-950 dark:text-white">
                ${totalPotentialSwitchingSavings.toFixed(2)}/month
              </p>
              <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                This is an estimate based on the cheapest recommended
                alternative for each workload. It is separate from the
                pricing optimization savings above and is not included
                in the optimized monthly cost. Model quality and actual
                usage costs should be validated before switching.
              </p>
            </div>

            <h2 className="mt-12 text-2xl font-semibold">
              Workload breakdown
            </h2>

            <div className="mt-5 space-y-5">
              {results.map(({ workload, result, recommendations }, index) => (
                <div
                  key={`${workload.provider}-${workload.model}-${index}`}
                  className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#18181b] dark:shadow-none"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold">
                        {workload.model}
                      </p>
                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                        {workload.provider}
                      </p>
                    </div>

                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
                      Workload {index + 1}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                    <span className="rounded-full bg-zinc-100 px-3 py-1 dark:bg-white/5">
                      Task: {workload.task}
                    </span>
                    <span className="rounded-full bg-zinc-100 px-3 py-1 dark:bg-white/5">
                      Quality: {workload.quality}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-3">
                    <div>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Current cost
                      </p>
                      <p className="mt-2 text-xl font-semibold">
                        ${result.currentCost.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Optimized cost
                      </p>
                      <p className="mt-2 text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                        ${result.optimizedCost.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Monthly savings
                      </p>
                      <p className="mt-2 text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                        ${result.savings.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 border-t border-zinc-200 pt-6 dark:border-white/10">
                    <h3 className="text-lg font-semibold">
                      Suitable cheaper alternatives
                    </h3>

                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                      Alternatives pass preliminary task and quality filters.
                      Test them with real outputs before switching.
                    </p>

                    {recommendations.length === 0 ? (
                      <p className="mt-4 text-sm text-zinc-500">
                        No cheaper alternatives passed the current suitability
                        filters.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-3">
                        {recommendations.map((recommendation) => (
                          <div
                            key={recommendation.model}
                            className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-white/10 dark:bg-[#09090b]"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-medium">
                                  {recommendation.model}
                                </p>
                                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                  {recommendation.provider}
                                </p>
                              </div>

                              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
                                {recommendation.savingsPercentage.toFixed(1)}%
                                cheaper
                              </span>
                            </div>

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              <div>
                                <p className="text-xs text-zinc-500">
                                  Estimated monthly cost
                                </p>
                                <p className="mt-1 font-semibold">
                                  ${recommendation.estimatedMonthlyCost.toFixed(2)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-zinc-500">
                                  Potential monthly savings
                                </p>
                                <p className="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">
                                  ${recommendation.monthlySavings.toFixed(2)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-zinc-500">
                                  Potential annual savings
                                </p>
                                <p className="mt-1 font-semibold">
                                  ${(recommendation.monthlySavings * 12).toFixed(2)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 rounded-lg border border-blue-400/30 bg-blue-50 p-3 text-sm text-blue-700 dark:border-blue-400/20 dark:bg-blue-400/5 dark:text-blue-200">
                              Preliminary compatibility assessment
                            </div>

                            <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-50 p-3 text-xs leading-5 text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/5 dark:text-amber-200">
                              {recommendation.qualityNote}
                            </p>

                            <a
                              href={recommendation.source}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 inline-block text-xs text-emerald-600 underline dark:text-emerald-400"
                            >
                              View official pricing source
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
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
