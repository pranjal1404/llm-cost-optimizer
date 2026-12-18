
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Sparkles,
  Loader2,
  Settings2,
} from "lucide-react";
import { pricing } from "@/lib/pricing";

const providers = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Together AI",
];

const taskTypes = [
  "Chat / Conversation",
  "Code Generation",
  "Summarization",
  "Classification",
  "Data Extraction",
  "Other",
];

type Provider = (typeof providers)[number];
type Mode = "basic" | "advanced";

type Workload = {
  id: number;
  mode: Mode;
  provider: string;
  model: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  task: string;
  quality: string;
  cache: string;
  batch: string;
  cacheWritePercent: string;
  cacheDuration: "5m" | "1h";
  cacheStorageHours: string;
  cacheStorageTokens: string;
  peakPercent: string;
};

function getModelsForProvider(provider: string): string[] {
  return Object.entries(pricing)
    .filter(([, details]) => details.provider === provider)
    .map(([model]) => model);
}

const createWorkload = (id: number): Workload => ({
  id,
  mode: "basic",
  provider: "OpenAI",
  model: getModelsForProvider("OpenAI")[0] || "",
  requests: "",
  inputTokens: "",
  outputTokens: "",
  task: "Chat / Conversation",
  quality: "Standard",
  cache: "0",
  batch: "0",
  cacheWritePercent: "0",
  cacheDuration: "5m",
  cacheStorageHours: "0",
  cacheStorageTokens: "0",
  peakPercent: "0",
});

export default function AnalyzePage() {
  const router = useRouter();

  const [workloads, setWorkloads] = useState<Workload[]>([
    createWorkload(1),
  ]);

  const [description, setDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  function updateWorkload(
    id: number,
    field: keyof Workload,
    value: string
  ) {
    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id
          ? { ...workload, [field]: value }
          : workload
      )
    );
  }

  function changeMode(id: number, mode: Mode) {
    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id
          ? { ...workload, mode }
          : workload
      )
    );
  }

  function changeProvider(id: number, provider: Provider) {
    const models = getModelsForProvider(provider);

    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id
          ? {
              ...workload,
              provider,
              model: models[0] || "",
              cacheWritePercent: "0",
              cacheDuration: "5m",
              cacheStorageHours: "0",
              cacheStorageTokens: "0",
              peakPercent: "0",
            }
          : workload
      )
    );
  }

  function addWorkload() {
    setWorkloads((previous) => [
      ...previous,
      createWorkload(Date.now()),
    ]);
  }

  function removeWorkload(id: number) {
    setWorkloads((previous) =>
      previous.filter((workload) => workload.id !== id)
    );
  }

  async function handleAIIntake() {
    setAiError("");

    if (description.trim().length < 10) {
      setAiError(
        "Please describe your workload in at least 10 characters."
      );
      return;
    }

    setAiLoading(true);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ description }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.details || result.error || "AI extraction failed."
        );
      }

      if (!result.data?.workloads?.length) {
        throw new Error(
          "No workloads were extracted. Please try again."
        );
      }

      const extractedWorkloads: Workload[] =
        result.data.workloads.map(
          (
            item: {
              provider: string;
              model: string;
              requests: number;
              inputTokens: number;
              outputTokens: number;
              task: string;
              quality: string;
              cache: number;
              batch: number;
              cacheWritePercent?: number;
              cacheDuration?: "5m" | "1h";
              cacheStorageHours?: number;
              cacheStorageTokens?: number;
              peakPercent?: number;
            },
            index: number
          ) => {
            const cacheWritePercent =
              item.cacheWritePercent ?? 0;
            const cacheStorageHours =
              item.cacheStorageHours ?? 0;
            const cacheStorageTokens =
              item.cacheStorageTokens ?? 0;
            const peakPercent = item.peakPercent ?? 0;

            const hasAdvancedValues =
              cacheWritePercent > 0 ||
              cacheStorageHours > 0 ||
              cacheStorageTokens > 0 ||
              peakPercent > 0;

            return {
              id: Date.now() + index,
              mode: hasAdvancedValues ? "advanced" : "basic",
              provider: item.provider,
              model: item.model,
              requests: String(item.requests),
              inputTokens: String(item.inputTokens),
              outputTokens: String(item.outputTokens),
              task: item.task,
              quality:
                item.quality === "low"
                  ? "Basic"
                  : item.quality === "high"
                    ? "High"
                    : "Standard",
              cache: String(item.cache),
              batch: String(item.batch),
              cacheWritePercent: String(cacheWritePercent),
              cacheDuration: item.cacheDuration ?? "5m",
              cacheStorageHours: String(cacheStorageHours),
              cacheStorageTokens: String(cacheStorageTokens),
              peakPercent: String(peakPercent),
            };
          }
        );

      setWorkloads(extractedWorkloads);
      setAiError("");
      setDescription("");
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : "Something went wrong during AI extraction."
      );
    } finally {
      setAiLoading(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (workloads.length === 0) {
      alert("Please add at least one workload.");
      return;
    }

    const workloadsForCalculation = workloads.map((workload) => {
      const modelPricing = pricing[workload.model];

      if (workload.mode === "basic" || !modelPricing) {
        return {
          ...workload,
          cacheWritePercent: "0",
          cacheDuration: "5m" as const,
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
            ? workload.cacheWritePercent
            : "0",

        cacheStorageHours:
          modelPricing.cacheStoragePerMillionTokensPerHour !==
          undefined
            ? workload.cacheStorageHours
            : "0",

        cacheStorageTokens:
          modelPricing.cacheStoragePerMillionTokensPerHour !==
          undefined
            ? workload.cacheStorageTokens
            : "0",

        peakPercent:
          modelPricing.peak !== undefined
            ? workload.peakPercent
            : "0",
      };
    });

    for (let index = 0; index < workloads.length; index++) {
      const workload = workloads[index];
      const calculationWorkload = workloadsForCalculation[index];

      const validModels = getModelsForProvider(workload.provider);
      const modelPricing = pricing[workload.model];

      if (!validModels.includes(workload.model) || !modelPricing) {
        alert(
          `Please select a valid model for ${workload.provider}.`
        );
        return;
      }

      const requiredNumbers = [
        workload.requests,
        workload.inputTokens,
        workload.outputTokens,
        workload.cache,
        workload.batch,
      ].map(Number);

      if (
        requiredNumbers.some(
          (value) => !Number.isFinite(value) || value < 0
        )
      ) {
        alert("Please enter valid non-negative numbers.");
        return;
      }

      if (
        Number(workload.requests) <= 0 ||
        Number(workload.cache) > 100 ||
        Number(workload.batch) > 100
      ) {
        alert(
          "Requests must be greater than zero. Percentages cannot exceed 100."
        );
        return;
      }

      if (
        !Number.isInteger(Number(workload.requests)) ||
        !Number.isInteger(Number(workload.inputTokens)) ||
        !Number.isInteger(Number(workload.outputTokens))
      ) {
        alert("Requests and token counts must be whole numbers.");
        return;
      }

      if (workload.mode === "advanced") {
        const advancedNumbers = [
          calculationWorkload.cacheWritePercent,
          calculationWorkload.cacheStorageHours,
          calculationWorkload.cacheStorageTokens,
          calculationWorkload.peakPercent,
        ].map(Number);

        if (
          advancedNumbers.some(
            (value) => !Number.isFinite(value) || value < 0
          )
        ) {
          alert(
            "Please enter valid non-negative advanced pricing values."
          );
          return;
        }

        if (
          Number(calculationWorkload.cacheWritePercent) > 100 ||
          Number(calculationWorkload.peakPercent) > 100
        ) {
          alert("Advanced pricing percentages cannot exceed 100.");
          return;
        }

        if (
          Number(workload.cache) +
            Number(calculationWorkload.cacheWritePercent) >
          100
        ) {
          alert(
            "Repeated prompt cache and cache-write percentages cannot add up to more than 100%."
          );
          return;
        }

        if (
          !Number.isInteger(
            Number(calculationWorkload.cacheStorageTokens)
          )
        ) {
          alert("Cache storage tokens must be a whole number.");
          return;
        }

        if (
          (Number(calculationWorkload.cacheStorageHours) === 0 &&
            Number(calculationWorkload.cacheStorageTokens) > 0) ||
          (Number(calculationWorkload.cacheStorageHours) > 0 &&
            Number(calculationWorkload.cacheStorageTokens) === 0)
        ) {
          alert(
            "Please enter both cache storage tokens and storage hours."
          );
          return;
        }
      }
    }

    localStorage.setItem(
      "tokentally-workloads",
      JSON.stringify(workloadsForCalculation)
    );

    router.push("/analyze/result");
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-emerald-400 dark:border-white/10 dark:bg-[#18181b] dark:text-white dark:placeholder:text-zinc-600";

  const labelClass =
    "text-sm font-medium text-zinc-700 dark:text-zinc-300";

  return (
    <main className="min-h-screen bg-zinc-50 px-5 py-8 text-zinc-950 transition-colors dark:bg-[#09090b] dark:text-white md:px-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <div className="mb-10">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
            <Sparkles size={16} />
            TOKEN TALLY ANALYZER
          </div>

          <h1 className="text-3xl font-bold md:text-5xl">
            Understand your AI workload.
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-zinc-600 dark:text-zinc-400">
            Describe your AI usage in plain English or manually add your
            providers, models, and monthly usage.
          </p>
        </div>

        {/* AI WORKLOAD INTAKE */}
        <section className="mb-8 rounded-2xl border border-emerald-400/30 bg-white p-5 shadow-sm dark:border-emerald-400/20 dark:bg-[#111114] dark:shadow-none md:p-8">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="text-emerald-600 dark:text-emerald-400" size={20} />
            <h2 className="text-xl font-semibold">
              Describe your AI workload
            </h2>
          </div>

          <p className="mb-4 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Tell us which models you use, how many requests you process,
            and your average token usage. Gemini will convert your
            description into editable workload entries.
          </p>

          <textarea
            rows={5}
            maxLength={4000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Example: We process 100,000 monthly customer support requests using GPT-4.1 mini. Each request uses 2,000 input tokens and 400 output tokens. Around 60% share a repeated prompt prefix, and 30% are batch eligible. We need medium quality."
            className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm leading-6 text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-emerald-400 dark:border-white/10 dark:bg-[#18181b] dark:text-white dark:placeholder:text-zinc-600"
          />

          <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <span className="text-xs text-zinc-500">
              {description.length}/4000 characters
            </span>

            <button
              type="button"
              onClick={handleAIIntake}
              disabled={aiLoading || description.trim().length < 10}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 py-3 text-sm font-semibold text-black transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {aiLoading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Extracting workload...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Generate with AI
                </>
              )}
            </button>
          </div>

          {aiError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300"
            >
              {aiError}
            </div>
          )}

          <p className="mt-4 text-xs text-zinc-500">
            AI-generated values may need correction. Review every field
            before continuing. You can also use manual entry below.
          </p>
        </section>

        <div className="mb-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-zinc-200 dark:bg-white/10" />
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Or enter workloads manually
          </span>
          <div className="h-px flex-1 bg-zinc-200 dark:bg-white/10" />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {workloads.map((workload, index) => {
              const availableModels = getModelsForProvider(
                workload.provider
              );

              const modelPricing = pricing[workload.model];

              const supportsCacheWrites =
                modelPricing?.cacheWrite5m !== undefined &&
                modelPricing?.cacheWrite1h !== undefined;

              const supportsCacheStorage =
                modelPricing?.cacheStoragePerMillionTokensPerHour !==
                undefined;

              const supportsPeakPricing =
                modelPricing?.peak !== undefined;

              const hasAdvancedPricing =
                supportsCacheWrites ||
                supportsCacheStorage ||
                supportsPeakPricing;

              return (
                <section
                  key={workload.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#111114] dark:shadow-none md:p-8"
                >
                  <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-lg font-semibold">
                        Workload {index + 1}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-500">
                        Configure your provider and usage
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-white/10 dark:bg-[#18181b]">
                        <button
                          type="button"
                          onClick={() =>
                            changeMode(workload.id, "basic")
                          }
                          aria-pressed={workload.mode === "basic"}
                          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                            workload.mode === "basic"
                              ? "bg-emerald-400 text-black"
                              : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                          }`}
                        >
                          Basic
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            changeMode(workload.id, "advanced")
                          }
                          aria-pressed={workload.mode === "advanced"}
                          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                            workload.mode === "advanced"
                              ? "bg-emerald-400 text-black"
                              : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                          }`}
                        >
                          Advanced
                        </button>
                      </div>

                      {workloads.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeWorkload(workload.id)}
                          className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400"
                          aria-label="Remove workload"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <label className={labelClass}>
                      AI Provider
                      <select
                        className={inputClass}
                        value={workload.provider}
                        onChange={(event) =>
                          changeProvider(
                            workload.id,
                            event.target.value as Provider
                          )
                        }
                      >
                        {providers.map((provider) => (
                          <option key={provider} value={provider}>
                            {provider}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className={labelClass}>
                      AI Model
                      <select
                        required
                        className={inputClass}
                        value={workload.model}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "model",
                            event.target.value
                          )
                        }
                      >
                        {availableModels.map((model) => (
                          <option key={model} value={model}>
                            {model}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className={labelClass}>
                      Monthly requests
                      <input
                        required
                        type="number"
                        min="1"
                        step="1"
                        className={inputClass}
                        placeholder="e.g. 100000"
                        value={workload.requests}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "requests",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label className={labelClass}>
                      Average input tokens per request
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        placeholder="e.g. 1500"
                        value={workload.inputTokens}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "inputTokens",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label className={labelClass}>
                      Average output tokens per request
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        className={inputClass}
                        placeholder="e.g. 500"
                        value={workload.outputTokens}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "outputTokens",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label className={labelClass}>
                      Task type
                      <select
                        className={inputClass}
                        value={workload.task}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "task",
                            event.target.value
                          )
                        }
                      >
                        {taskTypes.map((task) => (
                          <option key={task}>{task}</option>
                        ))}
                      </select>
                    </label>

                    <label className={labelClass}>
                      Quality requirement
                      <select
                        className={inputClass}
                        value={workload.quality}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "quality",
                            event.target.value
                          )
                        }
                      >
                        <option>Basic</option>
                        <option>Standard</option>
                        <option>High</option>
                      </select>
                    </label>

                    <label className={labelClass}>
                      Repeated prompt prefix / cache hits (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        className={inputClass}
                        value={workload.cache}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "cache",
                            event.target.value
                          )
                        }
                      />
                      <span className="mt-1 block text-xs text-zinc-500">
                        Percentage of input tokens expected to be served
                        from cached prompts.
                      </span>
                    </label>

                    <label className={labelClass}>
                      Batch-eligible requests (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        className={inputClass}
                        value={workload.batch}
                        onChange={(event) =>
                          updateWorkload(
                            workload.id,
                            "batch",
                            event.target.value
                          )
                        }
                      />
                      <span className="mt-1 block text-xs text-zinc-500">
                        Percentage of usage that can tolerate batch
                        processing.
                      </span>
                    </label>
                  </div>

                  {/* ADVANCED PRICING OPTIONS */}
                  {workload.mode === "advanced" &&
                    hasAdvancedPricing && (
                      <div className="mt-8 border-t border-zinc-200 pt-6 dark:border-white/10">
                        <div className="mb-5">
                          <h3 className="flex items-center gap-2 font-semibold">
                            <Settings2
                              size={17}
                              className="text-emerald-600 dark:text-emerald-400"
                            />
                            Advanced pricing options
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-zinc-500">
                            These settings are specific to the selected
                            provider and model. Leave them at zero if they
                            do not apply to your workload.
                          </p>
                        </div>

                        <div className="grid gap-6 md:grid-cols-2">
                          {supportsCacheWrites && (
                            <>
                              <label className={labelClass}>
                                Cache-write tokens (%)
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="any"
                                  className={inputClass}
                                  value={workload.cacheWritePercent}
                                  onChange={(event) =>
                                    updateWorkload(
                                      workload.id,
                                      "cacheWritePercent",
                                      event.target.value
                                    )
                                  }
                                />
                                <span className="mt-1 block text-xs text-zinc-500">
                                  Percentage of input tokens written to
                                  the prompt cache instead of read from it.
                                </span>
                              </label>

                              <label className={labelClass}>
                                Cache-write duration
                                <select
                                  className={inputClass}
                                  value={workload.cacheDuration}
                                  onChange={(event) =>
                                    updateWorkload(
                                      workload.id,
                                      "cacheDuration",
                                      event.target.value
                                    )
                                  }
                                >
                                  <option value="5m">
                                    5-minute cache
                                  </option>
                                  <option value="1h">
                                    1-hour cache
                                  </option>
                                </select>
                                <span className="mt-1 block text-xs text-zinc-500">
                                  Longer cache duration may have a
                                  different write price.
                                </span>
                              </label>
                            </>
                          )}

                          {supportsCacheStorage && (
                            <>
                              <label className={labelClass}>
                                Cache storage tokens
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  className={inputClass}
                                  placeholder="e.g. 2000000"
                                  value={workload.cacheStorageTokens}
                                  onChange={(event) =>
                                    updateWorkload(
                                      workload.id,
                                      "cacheStorageTokens",
                                      event.target.value
                                    )
                                  }
                                />
                                <span className="mt-1 block text-xs text-zinc-500">
                                  Number of tokens kept in cache storage.
                                </span>
                              </label>

                              <label className={labelClass}>
                                Cache storage duration (hours)
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  className={inputClass}
                                  placeholder="e.g. 10"
                                  value={workload.cacheStorageHours}
                                  onChange={(event) =>
                                    updateWorkload(
                                      workload.id,
                                      "cacheStorageHours",
                                      event.target.value
                                    )
                                  }
                                />
                                <span className="mt-1 block text-xs text-zinc-500">
                                  How long the cached tokens are stored.
                                </span>
                              </label>
                            </>
                          )}

                          {supportsPeakPricing && (
                            <label className={labelClass}>
                              Peak-hour usage (%)
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="any"
                                className={inputClass}
                                value={workload.peakPercent}
                                onChange={(event) =>
                                  updateWorkload(
                                    workload.id,
                                    "peakPercent",
                                    event.target.value
                                  )
                                }
                              />
                              <span className="mt-1 block text-xs text-zinc-500">
                                Percentage of usage billed at peak-hour
                                rates. Remaining usage uses standard rates.
                              </span>
                            </label>
                          )}
                        </div>
                      </div>
                    )}

                  {workload.mode === "advanced" &&
                    !hasAdvancedPricing && (
                      <p className="mt-6 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600 dark:border-white/10 dark:bg-[#18181b] dark:text-zinc-400">
                        This model does not currently have additional
                        provider-specific advanced pricing options.
                      </p>
                    )}
                </section>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addWorkload}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 py-4 text-sm font-medium text-zinc-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-white/20 dark:text-zinc-300 dark:hover:border-emerald-400 dark:hover:text-emerald-400"
          >
            <Plus size={18} />
            Add another workload
          </button>

          <button
            type="submit"
            className="mt-6 w-full rounded-xl bg-emerald-400 py-4 font-semibold text-black transition hover:bg-emerald-300"
          >
            Save workloads and continue
          </button>
        </form>
      </div>
    </main>
  );
}
