
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { calculateCost, Workload } from "@/lib/costEngine";
import {
  getRecommendations,
  ModelRecommendation,
} from "@/lib/recommendations";

type WorkloadResult = {
  workload: Workload;
  result: ReturnType<typeof calculateCost>;
  recommendations: ModelRecommendation[];
};

export default function ResultPage() {
  const [results, setResults] = useState<WorkloadResult[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [reportId, setReportId] = useState("");

  const [email, setEmail] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailMessage, setEmailMessage] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tokentally-workloads");

      if (!saved) {
        setError("No saved workloads found. Please enter your workload first.");
        return;
      }

      const workloads: Workload[] = JSON.parse(saved);

      if (!Array.isArray(workloads) || workloads.length === 0) {
        setError("No valid workloads found. Please enter your workload first.");
        return;
      }

      const calculatedResults = workloads.map((workload) => ({
        workload,
        result: calculateCost(workload),
        recommendations: getRecommendations(workload, 3),
      }));

      setResults(calculatedResults);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to calculate costs."
      );
    }
  }, []);

  async function handleSaveReport() {
    if (results.length === 0 || saving || reportId) return;

    setSaving(true);
    setSaveMessage("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workloads: results.map((item) => item.workload),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save report.");
      }

      setReportId(data.reportId);
      setSaveMessage("Report saved successfully!");
    } catch (err) {
      setSaveMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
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
    totalCurrentCost > 0
      ? (totalSavings / totalCurrentCost) * 100
      : 0;

  const totalPotentialSwitchingSavings = results.reduce(
    (total, item) =>
      total + (item.recommendations[0]?.monthlySavings ?? 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#09090b] px-6 py-16 text-white">
      <div className="mx-auto max-w-5xl">
        <Link href="/analyze" className="text-sm text-emerald-400">
          ← Back to analyzer
        </Link>

        <h1 className="mt-8 text-4xl font-bold">Your cost analysis</h1>

        <p className="mt-3 text-zinc-400">
          Monthly cost analysis across all your AI workloads
        </p>

        {error && (
          <p className="mt-8 rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-400">
            {error}
          </p>
        )}

        {results.length > 0 && (
          <>
            <div className="mt-8 rounded-2xl border border-white/10 bg-[#18181b] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    Save your cost analysis
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    Store this report securely in your database.
                  </p>
                </div>

                <button
                  onClick={handleSaveReport}
                  disabled={saving || Boolean(reportId)}
                  className="rounded-lg bg-emerald-400 px-5 py-3 font-semibold text-black transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : reportId
                      ? "Report saved"
                      : "Save report"}
                </button>
              </div>

              {saveMessage && (
                <p className="mt-4 text-sm text-emerald-400">
                  {saveMessage}
                </p>
              )}

              {reportId && (
                <p className="mt-2 break-all text-xs text-zinc-500">
                  Report ID: {reportId}
                </p>
              )}

              <div className="mt-6 border-t border-white/10 pt-5">
                <h3 className="font-semibold">Email your report</h3>

                <p className="mt-1 text-sm text-zinc-400">
                  Receive your saved cost analysis directly in your inbox.
                </p>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="flex-1 rounded-lg border border-white/10 bg-[#09090b] px-4 py-3 text-white outline-none focus:border-emerald-400"
                  />

                  <button
                    onClick={handleSendEmail}
                    disabled={!reportId || sendingEmail}
                    className="rounded-lg bg-blue-500 px-5 py-3 font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sendingEmail ? "Sending..." : "Email report"}
                  </button>
                </div>

                {emailMessage && (
                  <p className="mt-3 text-sm text-emerald-400">
                    {emailMessage}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#18181b] p-6">
                <p className="text-sm text-zinc-400">Current monthly cost</p>
                <p className="mt-3 text-3xl font-bold">
                  ${totalCurrentCost.toFixed(2)}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-6">
                <p className="text-sm text-zinc-400">Optimized monthly cost</p>
                <p className="mt-3 text-3xl font-bold text-emerald-400">
                  ${totalOptimizedCost.toFixed(2)}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#18181b] p-6">
                <p className="text-sm text-zinc-400">
                  Monthly savings from pricing optimizations
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-400">
                  ${totalSavings.toFixed(2)}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#18181b] p-6">
                <p className="text-sm text-zinc-400">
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

            <div className="mt-6 rounded-xl border border-blue-400/20 bg-blue-400/5 p-5">
              <h2 className="font-semibold text-blue-200">
                Potential additional savings from switching models
              </h2>
              <p className="mt-2 text-2xl font-bold text-white">
                ${totalPotentialSwitchingSavings.toFixed(2)}/month
              </p>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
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
                  className="rounded-2xl border border-white/10 bg-[#18181b] p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold">
                        {workload.model}
                      </p>
                      <p className="mt-1 text-sm text-zinc-400">
                        {workload.provider}
                      </p>
                    </div>

                    <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-sm text-emerald-400">
                      Workload {index + 1}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-zinc-400">
                    <span className="rounded-full bg-white/5 px-3 py-1">
                      Task: {workload.task}
                    </span>
                    <span className="rounded-full bg-white/5 px-3 py-1">
                      Quality: {workload.quality}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-5 sm:grid-cols-3">
                    <div>
                      <p className="text-sm text-zinc-400">Current cost</p>
                      <p className="mt-2 text-xl font-semibold">
                        ${result.currentCost.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-zinc-400">Optimized cost</p>
                      <p className="mt-2 text-xl font-semibold text-emerald-400">
                        ${result.optimizedCost.toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-zinc-400">Monthly savings</p>
                      <p className="mt-2 text-xl font-semibold text-emerald-400">
                        ${result.savings.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 border-t border-white/10 pt-6">
                    <h3 className="text-lg font-semibold">
                      Suitable cheaper alternatives
                    </h3>

                    <p className="mt-2 text-sm text-zinc-400">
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
                            className="rounded-xl border border-white/10 bg-[#09090b] p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-medium">
                                  {recommendation.model}
                                </p>
                                <p className="mt-1 text-sm text-zinc-400">
                                  {recommendation.provider}
                                </p>
                              </div>

                              <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-400">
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
                                <p className="mt-1 font-semibold text-emerald-400">
                                  ${recommendation.monthlySavings.toFixed(2)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-zinc-500">
                                  Potential annual savings
                                </p>
                                <p className="mt-1 font-semibold text-emerald-400">
                                  ${(recommendation.monthlySavings * 12).toFixed(2)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 rounded-lg border border-blue-400/20 bg-blue-400/5 p-3 text-sm text-blue-200">
                              Preliminary compatibility assessment
                            </div>

                            <p className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200">
                              {recommendation.qualityNote}
                            </p>

                            <a
                              href={recommendation.source}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 inline-block text-xs text-emerald-400 underline"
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
