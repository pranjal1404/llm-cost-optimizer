
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Sparkles, Loader2 } from "lucide-react";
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

type Workload = {
  id: number;
  provider: string;
  model: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  task: string;
  quality: string;
  cache: string;
  batch: string;
};

function getModelsForProvider(provider: string): string[] {
  return Object.entries(pricing)
    .filter(([, details]) => details.provider === provider)
    .map(([model]) => model);
}

const createWorkload = (id: number): Workload => ({
  id,
  provider: "OpenAI",
  model: getModelsForProvider("OpenAI")[0] || "",
  requests: "",
  inputTokens: "",
  outputTokens: "",
  task: "Chat / Conversation",
  quality: "Standard",
  cache: "0",
  batch: "0",
});

export default function AnalyzePage() {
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

  function changeProvider(id: number, provider: Provider) {
    const models = getModelsForProvider(provider);

    setWorkloads((previous) =>
      previous.map((workload) =>
        workload.id === id
          ? {
              ...workload,
              provider,
              model: models[0] || "",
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
      setAiError("Please describe your workload in at least 10 characters.");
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
        throw new Error("No workloads were extracted. Please try again.");
      }

      const extractedWorkloads: Workload[] = result.data.workloads.map(
        (item: {
          provider: string;
          model: string;
          requests: number;
          inputTokens: number;
          outputTokens: number;
          task: string;
          quality: string;
          cache: number;
          batch: number;
        }, index: number) => ({
          id: Date.now() + index,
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
        })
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

    for (const workload of workloads) {
      const validModels = getModelsForProvider(workload.provider);

      if (!validModels.includes(workload.model)) {
        alert(`Please select a valid model for ${workload.provider}.`);
        return;
      }

      const numbers = [
        workload.requests,
        workload.inputTokens,
        workload.outputTokens,
        workload.cache,
        workload.batch,
      ].map(Number);

      if (
        numbers.some(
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
    }

    localStorage.setItem(
      "tokentally-workloads",
      JSON.stringify(workloads)
    );

    window.location.href = "/analyze/result";
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-white/10 bg-[#18181b] px-3 py-3 text-sm text-white outline-none transition focus:border-emerald-400";

  const labelClass = "text-sm font-medium text-zinc-300";

  return (
    <main className="min-h-screen bg-[#09090b] px-5 py-8 text-white md:px-10">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <div className="mb-10">
          <div className="mb-4 flex items-center gap-2 text-sm font-medium text-emerald-400">
            <Sparkles size={16} />
            TOKEN TALLY ANALYZER
          </div>
          

          <h1 className="text-3xl font-bold md:text-5xl">
            Understand your AI workload.
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-zinc-400">
            Describe your AI usage in plain English or manually add your
            providers, models, and monthly usage.
          </p>
        </div>

        {/* AI WORKLOAD INTAKE */}
        <section className="mb-8 rounded-2xl border border-emerald-400/20 bg-[#111114] p-5 md:p-8">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="text-emerald-400" size={20} />
            <h2 className="text-xl font-semibold">
              Describe your AI workload
            </h2>
          </div>

          <p className="mb-4 text-sm leading-6 text-zinc-400">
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
            className="w-full resize-y rounded-xl border border-white/10 bg-[#18181b] p-4 text-sm leading-6 text-white outline-none placeholder:text-zinc-600 focus:border-emerald-400"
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
              className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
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
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Or enter workloads manually
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {workloads.map((workload, index) => {
              const availableModels = getModelsForProvider(
                workload.provider
              );

              return (
                <section
                  key={workload.id}
                  className="rounded-2xl border border-white/10 bg-[#111114] p-5 md:p-8"
                >
                  <div className="mb-7 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">
                        Workload {index + 1}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-500">
                        Configure your provider and usage
                      </p>
                    </div>

                    {workloads.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeWorkload(workload.id)}
                        className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                        aria-label="Remove workload"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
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
                      Repeated prompt prefix (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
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
                    </label>

                    <label className={labelClass}>
                      Batch-eligible requests (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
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
                    </label>
                  </div>
                </section>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addWorkload}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 py-4 text-sm font-medium text-zinc-300 transition hover:border-emerald-400 hover:text-emerald-400"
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
