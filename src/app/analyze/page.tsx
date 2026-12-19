"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import { pricing, PROVIDERS, type ProviderName } from "@/lib/pricing";
import {
  CANONICAL_TASKS,
  QUALITY_OPTIONS,
} from "@/lib/modelSuitability";

type Mode = "basic" | "advanced";

type Workload = {
  id: number;
  mode: Mode;
  name: string;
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
  inferredFields: string[];
};

const STORAGE_KEY = "tokentally-workloads";
const DESCRIPTION_KEY = "tokentally-intake-description";

const EXAMPLE_PROMPT =
  "We run a customer support bot on GPT-5.2, about 40k chats a month with a long repeated system prompt, plus a nightly job on Claude Sonnet that classifies 200k support tickets.";

function getModelsForProvider(provider: string): string[] {
  return Object.entries(pricing)
    .filter(([, details]) => details.provider === provider)
    .map(([model]) => model);
}

const createWorkload = (id: number): Workload => ({
  id,
  mode: "basic",
  name: "",
  provider: "OpenAI",
  model: getModelsForProvider("OpenAI")[0] || "gpt-5.2",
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
  inferredFields: [],
});

const FIELD_LABELS: Record<string, string> = {
  provider: "Provider",
  model: "Model",
  requests: "Monthly requests",
  inputTokens: "Input tokens",
  outputTokens: "Output tokens",
  task: "Task type",
  quality: "Quality bar",
  cache: "Repeated prefix %",
  batch: "Batch-eligible %",
  cacheWritePercent: "Cache write %",
  cacheDuration: "Cache duration",
  cacheStorageHours: "Storage hours",
  cacheStorageTokens: "Storage tokens",
  peakPercent: "Peak-hour %",
};

export default function AnalyzePage() {
  const router = useRouter();

  const [workloads, setWorkloads] = useState<Workload[]>([createWorkload(1)]);
  const [hydrated, setHydrated] = useState(false);

  const [description, setDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [reviewBanner, setReviewBanner] = useState(false);
  const [formError, setFormError] = useState("");

  // Restore saved form state across page reloads.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setWorkloads(
              parsed.map((item: Partial<Workload>, idx: number) => ({
                ...createWorkload(idx + 1),
                ...item,
                inferredFields: Array.isArray(item.inferredFields)
                  ? item.inferredFields
                  : [],
              }))
            );
          }
        }
        const savedDesc = localStorage.getItem(DESCRIPTION_KEY);
        if (savedDesc) setDescription(savedDesc);
      } catch {
        // Ignore corrupt localStorage and start fresh
      } finally {
        setHydrated(true);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Persist every workload change automatically across reloads.
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    } catch {
      // Storage quota exceeded or unavailable
    }
  }, [workloads, hydrated]);

  // Persist plain-English intake draft across reloads.
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(DESCRIPTION_KEY, description);
    } catch {
      // Storage unavailable
    }
  }, [description, hydrated]);

  function clearForm() {
    setWorkloads([createWorkload(1)]);
    setDescription("");
    setAiError("");
    setFormError("");
    setReviewBanner(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(DESCRIPTION_KEY);
    } catch {
      // Storage unavailable
    }
  }

  function updateWorkload<K extends keyof Workload>(
    id: number,
    field: K,
    value: Workload[K]
  ) {
    setFormError("");
    setWorkloads((previous) =>
      previous.map((w) => {
        if (w.id !== id) return w;
        const remainingInferred = w.inferredFields.filter((f) => f !== field);
        return { ...w, [field]: value, inferredFields: remainingInferred };
      })
    );
  }

  function changeProvider(id: number, provider: ProviderName) {
    const models = getModelsForProvider(provider);
    setWorkloads((previous) =>
      previous.map((w) => {
        if (w.id !== id) return w;
        return {
          ...w,
          provider,
          model: models[0] || "",
          cacheWritePercent: "0",
          cacheDuration: "5m",
          cacheStorageHours: "0",
          cacheStorageTokens: "0",
          peakPercent: "0",
          inferredFields: w.inferredFields.filter(
            (f) => f !== "provider" && f !== "model"
          ),
        };
      })
    );
  }

  function changeModel(id: number, model: string) {
    const rate = pricing[model];
    setWorkloads((previous) =>
      previous.map((w) => {
        if (w.id !== id) return w;
        return {
          ...w,
          model,
          cache: rate?.supportsCaching ? w.cache : "0",
          batch: rate?.supportsBatch ? w.batch : "0",
          cacheWritePercent:
            rate?.cacheWrite5m !== undefined && rate?.cacheWrite1h !== undefined
              ? w.cacheWritePercent
              : "0",
          cacheStorageHours:
            rate?.cacheStoragePerMillionTokensPerHour !== undefined
              ? w.cacheStorageHours
              : "0",
          cacheStorageTokens:
            rate?.cacheStoragePerMillionTokensPerHour !== undefined
              ? w.cacheStorageTokens
              : "0",
          peakPercent: rate?.peak !== undefined ? w.peakPercent : "0",
          inferredFields: w.inferredFields.filter((f) => f !== "model"),
        };
      })
    );
  }

  function addWorkload() {
    setWorkloads((prev) => {
      const nextId = prev.length > 0 ? Math.max(...prev.map((w) => w.id)) + 1 : 1;
      return [...prev, createWorkload(nextId)];
    });
  }

  function removeWorkload(id: number) {
    setWorkloads((prev) => (prev.length > 1 ? prev.filter((w) => w.id !== id) : prev));
  }

  function loadExampleWorkloads() {
    setFormError("");
    setAiError("");
    setReviewBanner(false);
    setWorkloads([
      {
        ...createWorkload(1),
        name: "Support chatbot",
        provider: "OpenAI",
        model: "gpt-5.2",
        requests: "40000",
        inputTokens: "2400",
        outputTokens: "450",
        task: "Chat / Conversation",
        quality: "Standard",
        cache: "60",
        batch: "0",
        inferredFields: [],
      },
      {
        ...createWorkload(2),
        name: "Nightly ticket tagging",
        provider: "Anthropic",
        model: "claude-sonnet-4-6",
        requests: "200000",
        inputTokens: "800",
        outputTokens: "120",
        task: "Classification / Extraction",
        quality: "Basic",
        cache: "0",
        batch: "100",
        inferredFields: [],
      },
    ]);
  }

  async function handleExtract() {
    setAiError("");
    setReviewBanner(false);

    if (description.trim().length < 10) {
      setAiError("Write at least a sentence (10+ characters) describing your workload.");
      return;
    }

    setAiLoading(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.success) {
        setAiError(
          payload.error ||
          "Could not extract workloads automatically. Please edit the manual form below."
        );
        return;
      }

      const extracted = payload.data.workloads as Array<{
        provider: string;
        model: string;
        requests: number;
        inputTokens: number;
        outputTokens: number;
        task: string;
        quality: "low" | "medium" | "high";
        cache: number;
        batch: number;
        cacheWritePercent?: number;
        cacheDuration?: "5m" | "1h";
        cacheStorageHours?: number;
        cacheStorageTokens?: number;
        peakPercent?: number;
        inferredFields?: string[];
      }>;

      const qualityMap = {
        low: "Basic",
        medium: "Standard",
        high: "High",
      };

      const mapped: Workload[] = extracted.map((item, idx) => {
        const hasAdvanced =
          (item.cacheWritePercent ?? 0) > 0 ||
          (item.cacheStorageHours ?? 0) > 0 ||
          (item.cacheStorageTokens ?? 0) > 0 ||
          (item.peakPercent ?? 0) > 0;

        return {
          id: idx + 1,
          mode: hasAdvanced ? "advanced" : "basic",
          name: item.task,
          provider: item.provider,
          model: item.model,
          requests: String(item.requests),
          inputTokens: String(item.inputTokens),
          outputTokens: String(item.outputTokens),
          task: item.task,
          quality: qualityMap[item.quality] ?? "Standard",
          cache: String(item.cache ?? 0),
          batch: String(item.batch ?? 0),
          cacheWritePercent: String(item.cacheWritePercent ?? 0),
          cacheDuration: item.cacheDuration ?? "5m",
          cacheStorageHours: String(item.cacheStorageHours ?? 0),
          cacheStorageTokens: String(item.cacheStorageTokens ?? 0),
          peakPercent: String(item.peakPercent ?? 0),
          inferredFields: item.inferredFields ?? [],
        };
      });

      setWorkloads(mapped);
      setReviewBanner(true);
    } catch {
      setAiError(
        "Network error reaching the AI extractor. Please fill out the manual form below."
      );
    } finally {
      setAiLoading(false);
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");

    for (let i = 0; i < workloads.length; i++) {
      const w = workloads[i];
      const req = Number(w.requests);
      const inp = Number(w.inputTokens);
      const out = Number(w.outputTokens);
      const cache = Number(w.cache);
      const batch = Number(w.batch);

      if (!w.model || !pricing[w.model]) {
        setFormError(`Line ${i + 1}: please choose a valid model.`);
        return;
      }
      if (!w.requests.trim() || !Number.isInteger(req) || req <= 0) {
        setFormError(`Line ${i + 1}: monthly requests must be a positive whole number.`);
        return;
      }
      if (!w.inputTokens.trim() || !Number.isInteger(inp) || inp < 0) {
        setFormError(`Line ${i + 1}: input tokens must be a whole number (0 or higher).`);
        return;
      }
      if (!w.outputTokens.trim() || !Number.isInteger(out) || out < 0) {
        setFormError(`Line ${i + 1}: output tokens must be a whole number (0 or higher).`);
        return;
      }
      if (cache < 0 || cache > 100 || batch < 0 || batch > 100) {
        setFormError(`Line ${i + 1}: cache and batch percentages must be between 0 and 100.`);
        return;
      }
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(workloads));
    router.push("/analyze/result");
  }

  const inputClass =
    "mt-1.5 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--foreground)]";
  const inferredClass =
    "border-amber-500/70 bg-amber-500/5 dark:border-amber-400/60";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader active="analyze" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-6 sm:py-14">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
              Step 1 of 2 · Workload inputs
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              Describe your LLM traffic
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Paste a plain-English summary or enter lines directly. Drafts autosave in your browser across reloads.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearForm}
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--muted)] transition hover:border-[var(--foreground)]/40 hover:text-[var(--foreground)]"
            >
              Clear form
            </button>
            <button
              type="button"
              onClick={loadExampleWorkloads}
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition hover:border-[var(--foreground)]/40"
            >
              Load example workload
            </button>
          </div>
        </header>

        {/* Plain-English AI Intake */}
        <section className="mb-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles size={15} className="text-[var(--accent)]" />
                Plain-English intake (optional)
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                We extract editable fields for your review before running any cost math. Hard-capped at $5/day in API usage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDescription(EXAMPLE_PROMPT)}
              className="shrink-0 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Try sample text
            </button>
          </div>

          <label htmlFor="intake-text" className="sr-only">
            Describe your LLM workload in plain English
          </label>
          <textarea
            id="intake-text"
            rows={3}
            maxLength={4000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={EXAMPLE_PROMPT}
            className="mt-4 w-full resize-y rounded-md border border-[var(--border)] bg-[var(--background)] p-3 text-sm leading-6 text-[var(--foreground)] outline-none transition focus:border-[var(--foreground)]"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
              {description.length} / 4,000 chars
            </span>
            <button
              type="button"
              onClick={handleExtract}
              disabled={aiLoading}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 text-xs font-semibold text-[var(--foreground)] transition hover:border-[var(--foreground)]/40 disabled:opacity-60"
            >
              {aiLoading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Extracting fields…
                </>
              ) : (
                "Extract into form"
              )}
            </button>
          </div>

          {aiError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-5 text-[var(--foreground)]"
            >
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{aiError}</span>
            </div>
          )}

          {reviewBanner && (
            <div
              role="status"
              className="mt-4 rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs leading-5 text-[var(--foreground)]"
            >
              <strong>Review before calculating:</strong> Fields outlined in amber were inferred by the extractor. Edit anything that looks off, then click Calculate cost breakdown.
            </div>
          )}
        </section>

        {/* Manual editable workload form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {workloads.map((workload, index) => {
            const models = getModelsForProvider(workload.provider);
            const rate = pricing[workload.model];
            const isInferred = (field: string) =>
              workload.inferredFields.includes(field);
            const hasAdvancedFeatures =
              rate?.cacheWrite5m !== undefined ||
              rate?.cacheStoragePerMillionTokensPerHour !== undefined ||
              rate?.peak !== undefined;

            return (
              <fieldset
                key={workload.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
              >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <legend className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Line {index + 1}
                    </legend>
                    <input
                      type="text"
                      aria-label={`Label for workload line ${index + 1}`}
                      value={workload.name}
                      onChange={(e) =>
                        updateWorkload(workload.id, "name", e.target.value)
                      }
                      placeholder="Label (e.g. Support bot)"
                      className="rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-medium text-[var(--foreground)] placeholder:text-[var(--muted)]/70 hover:border-[var(--border)] focus:border-[var(--border)] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    {workload.inferredFields.length > 0 && (
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        {workload.inferredFields.length} inferred
                      </span>
                    )}
                    {workloads.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeWorkload(workload.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[var(--muted)] transition hover:bg-red-500/10 hover:text-red-600"
                        aria-label={`Remove workload line ${index + 1}`}
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {workload.inferredFields.length > 0 && (
                  <p className="mb-4 text-xs text-amber-700 dark:text-amber-300">
                    Inferred from text:{" "}
                    {workload.inferredFields
                      .map((f) => FIELD_LABELS[f] ?? f)
                      .join(", ")}
                    . Editing a field clears its inferred flag.
                  </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`provider-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Provider {isInferred("provider") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <select
                      id={`provider-${workload.id}`}
                      value={workload.provider}
                      onChange={(e) =>
                        changeProvider(workload.id, e.target.value as ProviderName)
                      }
                      className={`${inputClass} ${isInferred("provider") ? inferredClass : ""}`}
                    >
                      {PROVIDERS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`model-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Model {isInferred("model") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <select
                      id={`model-${workload.id}`}
                      value={workload.model}
                      onChange={(e) => changeModel(workload.id, e.target.value)}
                      className={`${inputClass} font-mono text-xs ${isInferred("model") ? inferredClass : ""}`}
                    >
                      {models.map((m) => {
                        const info = pricing[m];
                        return (
                          <option key={m} value={m}>
                            {m} (${info.input}/${info.output} per 1M)
                            {info.modelStatus === "deprecated" ? " — legacy" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor={`requests-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Requests / month {isInferred("requests") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <input
                      id={`requests-${workload.id}`}
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={workload.requests}
                      onChange={(e) =>
                        updateWorkload(workload.id, "requests", e.target.value)
                      }
                      placeholder="40000"
                      className={`${inputClass} font-mono tabular-nums ${isInferred("requests") ? inferredClass : ""}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`input-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Avg input tokens {isInferred("inputTokens") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <input
                      id={`input-${workload.id}`}
                      type="number"
                      min={0}
                      step={1}
                      required
                      value={workload.inputTokens}
                      onChange={(e) =>
                        updateWorkload(workload.id, "inputTokens", e.target.value)
                      }
                      placeholder="2000"
                      className={`${inputClass} font-mono tabular-nums ${isInferred("inputTokens") ? inferredClass : ""}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`output-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Avg output tokens {isInferred("outputTokens") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <input
                      id={`output-${workload.id}`}
                      type="number"
                      min={0}
                      step={1}
                      required
                      value={workload.outputTokens}
                      onChange={(e) =>
                        updateWorkload(workload.id, "outputTokens", e.target.value)
                      }
                      placeholder="450"
                      className={`${inputClass} font-mono tabular-nums ${isInferred("outputTokens") ? inferredClass : ""}`}
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`task-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Task type {isInferred("task") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <select
                      id={`task-${workload.id}`}
                      value={workload.task}
                      onChange={(e) =>
                        updateWorkload(workload.id, "task", e.target.value)
                      }
                      className={`${inputClass} ${isInferred("task") ? inferredClass : ""}`}
                    >
                      {CANONICAL_TASKS.map((task) => (
                        <option key={task} value={task}>
                          {task}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`quality-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Quality requirement {isInferred("quality") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <select
                      id={`quality-${workload.id}`}
                      value={workload.quality}
                      onChange={(e) =>
                        updateWorkload(workload.id, "quality", e.target.value)
                      }
                      className={`${inputClass} ${isInferred("quality") ? inferredClass : ""}`}
                    >
                      {QUALITY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`cache-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Repeated prefix % (caching) {isInferred("cache") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <input
                      id={`cache-${workload.id}`}
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={workload.cache}
                      onChange={(e) =>
                        updateWorkload(workload.id, "cache", e.target.value)
                      }
                      className={`${inputClass} font-mono tabular-nums ${isInferred("cache") ? inferredClass : ""}`}
                    />
                    <span className="mt-1 block text-[11px] text-[var(--muted)]">
                      {rate?.supportsCaching
                        ? "Share of input tokens that repeat (system prompt, shared docs)."
                        : "Current model does not discount cached inputs (still tested on alternatives)."}
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor={`batch-${workload.id}`}
                      className="block text-xs font-medium text-[var(--foreground)]"
                    >
                      Can wait up to 24h % (batch) {isInferred("batch") && <span className="text-amber-600">· inferred</span>}
                    </label>
                    <input
                      id={`batch-${workload.id}`}
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={workload.batch}
                      onChange={(e) =>
                        updateWorkload(workload.id, "batch", e.target.value)
                      }
                      className={`${inputClass} font-mono tabular-nums ${isInferred("batch") ? inferredClass : ""}`}
                    />
                    <span className="mt-1 block text-[11px] text-[var(--muted)]">
                      {rate?.supportsBatch
                        ? "Share of traffic eligible for async 24-hour batch pricing."
                        : "Current model lacks batch API discount (still tested on alternatives)."}
                    </span>
                  </div>
                </div>

                {/* Provider-specific advanced pricing options */}
                {hasAdvancedFeatures && (
                  <div className="mt-5 border-t border-[var(--border)] pt-4">
                    <button
                      type="button"
                      onClick={() =>
                        updateWorkload(
                          workload.id,
                          "mode",
                          workload.mode === "advanced" ? "basic" : "advanced"
                        )
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--foreground)]"
                    >
                      {workload.mode === "advanced" ? (
                        <ChevronUp size={14} />
                      ) : (
                        <ChevronDown size={14} />
                      )}
                      Provider-specific pricing options (optional)
                    </button>

                    {workload.mode === "advanced" && (
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {rate?.cacheWrite5m !== undefined && (
                          <>
                            <div>
                              <label
                                htmlFor={`cache-write-${workload.id}`}
                                className="block text-xs font-medium"
                              >
                                New cache write %
                              </label>
                              <input
                                id={`cache-write-${workload.id}`}
                                type="number"
                                min={0}
                                max={100}
                                value={workload.cacheWritePercent}
                                onChange={(e) =>
                                  updateWorkload(
                                    workload.id,
                                    "cacheWritePercent",
                                    e.target.value
                                  )
                                }
                                className={`${inputClass} font-mono tabular-nums`}
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`cache-duration-${workload.id}`}
                                className="block text-xs font-medium"
                              >
                                Cache TTL
                              </label>
                              <select
                                id={`cache-duration-${workload.id}`}
                                value={workload.cacheDuration}
                                onChange={(e) =>
                                  updateWorkload(
                                    workload.id,
                                    "cacheDuration",
                                    e.target.value as "5m" | "1h"
                                  )
                                }
                                className={inputClass}
                              >
                                <option value="5m">5 minutes</option>
                                <option value="1h">1 hour</option>
                              </select>
                            </div>
                          </>
                        )}

                        {rate?.cacheStoragePerMillionTokensPerHour !== undefined && (
                          <>
                            <div>
                              <label
                                htmlFor={`storage-tokens-${workload.id}`}
                                className="block text-xs font-medium"
                              >
                                Cached storage tokens
                              </label>
                              <input
                                id={`storage-tokens-${workload.id}`}
                                type="number"
                                min={0}
                                value={workload.cacheStorageTokens}
                                onChange={(e) =>
                                  updateWorkload(
                                    workload.id,
                                    "cacheStorageTokens",
                                    e.target.value
                                  )
                                }
                                className={`${inputClass} font-mono tabular-nums`}
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`storage-hours-${workload.id}`}
                                className="block text-xs font-medium"
                              >
                                Storage duration (hours)
                              </label>
                              <input
                                id={`storage-hours-${workload.id}`}
                                type="number"
                                min={0}
                                value={workload.cacheStorageHours}
                                onChange={(e) =>
                                  updateWorkload(
                                    workload.id,
                                    "cacheStorageHours",
                                    e.target.value
                                  )
                                }
                                className={`${inputClass} font-mono tabular-nums`}
                              />
                            </div>
                          </>
                        )}

                        {rate?.peak !== undefined && (
                          <div>
                            <label
                              htmlFor={`peak-${workload.id}`}
                              className="block text-xs font-medium"
                            >
                              Peak-hour traffic % (DeepSeek UTC weekdays)
                            </label>
                            <input
                              id={`peak-${workload.id}`}
                              type="number"
                              min={0}
                              max={100}
                              value={workload.peakPercent}
                              onChange={(e) =>
                                updateWorkload(
                                  workload.id,
                                  "peakPercent",
                                  e.target.value
                                )
                              }
                              className={`${inputClass} font-mono tabular-nums`}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </fieldset>
            );
          })}

          {formError && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-col-reverse items-stretch justify-between gap-3 pt-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={addWorkload}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] transition hover:border-[var(--foreground)]/40"
            >
              <Plus size={15} />
              Add workload line
            </button>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--foreground)] px-6 py-2.5 text-sm font-medium text-[var(--background)] transition hover:opacity-90"
            >
              Calculate cost breakdown <ArrowRight size={15} />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
