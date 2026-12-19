import { pricing } from "./pricing";

export type TaskType =
  | "Chat / Conversation"
  | "Classification / Extraction"
  | "Summarization"
  | "Code Generation"
  | "RAG / Q&A"
  | "Agentic / Multi-step"
  // Legacy aliases kept for backwards compatibility with saved reports & tests
  | "Classification"
  | "Data Extraction"
  | "Other";

export type CanonicalTaskType =
  | "Chat / Conversation"
  | "Classification / Extraction"
  | "Summarization"
  | "Code Generation"
  | "RAG / Q&A"
  | "Agentic / Multi-step";

export const CANONICAL_TASKS: CanonicalTaskType[] = [
  "Chat / Conversation",
  "Classification / Extraction",
  "Summarization",
  "Code Generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
];

export type QualityLevel = "Basic" | "Standard" | "High";

export const QUALITY_OPTIONS: {
  value: QualityLevel;
  label: string;
  description: string;
}[] = [
  {
    value: "High",
    label: "Must stay frontier",
    description: "No noticeable drop in reasoning, tone, or accuracy.",
  },
  {
    value: "Standard",
    label: "Good enough is fine",
    description: "Minor phrasing differences okay if task accuracy holds.",
  },
  {
    value: "Basic",
    label: "Cheapest that works",
    description: "Structured output or simple labels; optimize for price.",
  },
];

export type SuitabilityResult = {
  suitable: boolean;
  score: number;
  tier: QualityLevel;
  reason: string;
  tradeOff: string;
  source: string;
};

type ModelCapability = {
  taskTiers: Record<CanonicalTaskType, QualityLevel>;
  score: number;
  summary: string;
  tradeOff: string;
  source: string;
};

// Per-task quality tiers backed by official model cards and pricing/benchmark docs.
// Detailed methodology and caveats live in MODEL_TIERS.md at the repository root.
const modelCapabilities: Record<string, ModelCapability> = {
  "claude-opus-4-7": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "High",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "High",
    },
    score: 98,
    summary: "Anthropic flagship for complex reasoning, coding, and long-horizon agents.",
    tradeOff: "Highest per-token list price in the catalog.",
    source: "https://platform.claude.com/docs/en/about-claude/models/overview",
  },
  "gpt-5.2": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "High",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "High",
    },
    score: 95,
    summary: "OpenAI flagship reasoning and general-purpose model.",
    tradeOff: "High output token price ($14/1M) penalizes verbose replies.",
    source: "https://developers.openai.com/api/docs/models",
  },
  "claude-sonnet-4-6": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "High",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "High",
    },
    score: 94,
    summary: "Balanced Anthropic workhorse for coding, RAG, and multi-step tool use.",
    tradeOff: "Slower and pricier than mini/flash tiers on simple tagging.",
    source: "https://platform.claude.com/docs/en/about-claude/models/overview",
  },
  "deepseek-v4-pro": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "High",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "High",
    },
    score: 93,
    summary: "Frontier-tier reasoning and coding at off-peak rates under $2/1M output.",
    tradeOff: "No batch API discount; peak-hour pricing doubles standard rates.",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  "gemini-3.1-pro": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "High",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "High",
    },
    score: 93,
    summary: "Google flagship model with strong long-context RAG and multimodal reasoning.",
    tradeOff: "Higher latency than Flash; explicit caching bills hourly storage.",
    source: "https://ai.google.dev/gemini-api/docs/models",
  },
  "gpt-5.4-mini": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "High",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "Standard",
    },
    score: 90,
    summary: "Lower-cost OpenAI tier that holds up on chat, extraction, and standard coding.",
    tradeOff: "Less headroom than GPT-5.2 on ambiguous multi-step tool chains.",
    source: "https://developers.openai.com/api/docs/models",
  },
  "mistral-medium-3.5": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "Standard",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "Standard",
    },
    score: 89,
    summary: "Mistral multimodal frontier tier with regional EU/US endpoint options.",
    tradeOff: "No prompt caching discount listed on this SKU.",
    source: "https://docs.mistral.ai/inference/pricing",
  },
  "mistral-large-4": {
    taskTiers: {
      "Chat / Conversation": "High",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "High",
      "RAG / Q&A": "High",
      "Agentic / Multi-step": "Standard",
    },
    score: 90,
    summary: "Mistral's strongest cost-to-quality tier with 90% cache read savings.",
    tradeOff: "Slightly weaker on deeply nested agentic recovery vs. Opus/GPT-5.2.",
    source: "https://docs.mistral.ai/inference/pricing",
  },
  "meta-llama/Llama-3.3-70B-Instruct": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Basic",
    },
    score: 86,
    summary: "Open-weight 70B flagship hosted on Together AI; strong for extraction and summaries.",
    tradeOff: "No prefix caching; flat $1.04/1M input and output rates.",
    source: "https://www.together.ai/pricing",
  },
  "gemini-3.6-flash": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "High",
      Summarization: "High",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Standard",
    },
    score: 87,
    summary: "Mid-tier Gemini Flash with caching, batch 50% off, and low latency.",
    tradeOff: "Introductory rates step up after December 31, 2026.",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  "claude-haiku-4-5": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "Standard",
      Summarization: "Standard",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Basic",
    },
    score: 84,
    summary: "Fast Anthropic small tier with full cache-write and batch support.",
    tradeOff: "Pricier per token than Flash/Nano/DeepSeek alternatives.",
    source: "https://platform.claude.com/docs/en/about-claude/models/overview",
  },
  "gemini-3.5-flash-lite": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "Standard",
      Summarization: "Standard",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Basic",
    },
    score: 85,
    summary: "High-throughput Google Lite tier suited to extraction and lightweight chat.",
    tradeOff: "Output rate ($2.50/1M) exceeds Mistral Small and DeepSeek Flash.",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  "deepseek-flash": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "Standard",
      Summarization: "Standard",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Basic",
    },
    score: 84,
    summary: "Very low off-peak input ($0.15/1M) and ultra-cheap cache hits ($0.003/1M).",
    tradeOff: "No batch API; 2× rate during UTC weekday peak hours.",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  "MiniMaxAI/MiniMax-M3.1": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "Standard",
      Summarization: "Standard",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Basic",
    },
    score: 84,
    summary: "Open-weight model on Together AI with prompt caching discounts.",
    tradeOff: "No batch discount; smaller community ecosystem for fine-tuning.",
    source: "https://www.together.ai/pricing",
  },
  "mistral-small-4": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "Standard",
      Summarization: "Standard",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Basic",
    },
    score: 82,
    summary: "Low-cost Mistral tier with 50% batch discount for async jobs.",
    tradeOff: "No prompt caching discount; weaker on multi-step tool recovery.",
    source: "https://docs.mistral.ai/inference/pricing",
  },
  "Qwen/Qwen3.8-Flash": {
    taskTiers: {
      "Chat / Conversation": "Standard",
      "Classification / Extraction": "Standard",
      Summarization: "Standard",
      "Code Generation": "Standard",
      "RAG / Q&A": "Standard",
      "Agentic / Multi-step": "Basic",
    },
    score: 82,
    summary: "Low-cost open-weight model served by Together AI ($0.15/$0.47).",
    tradeOff: "No caching or batch discounts; eval carefully on nuanced tone.",
    source: "https://www.together.ai/models/qwen3-8-flash",
  },
  "meta-llama/Llama-3.1-8B-Instruct-Turbo": {
    taskTiers: {
      "Chat / Conversation": "Basic",
      "Classification / Extraction": "Standard",
      Summarization: "Basic",
      "Code Generation": "Basic",
      "RAG / Q&A": "Basic",
      "Agentic / Multi-step": "Basic",
    },
    score: 74,
    summary: "Tiny open-weight 8B tier suited to tagging, routing, and binary classification.",
    tradeOff: "Not suitable for nuanced synthesis, coding, or long reasoning.",
    source: "https://www.together.ai/pricing",
  },
  "gpt-5-nano": {
    taskTiers: {
      "Chat / Conversation": "Basic",
      "Classification / Extraction": "Standard",
      Summarization: "Standard",
      "Code Generation": "Basic",
      "RAG / Q&A": "Basic",
      "Agentic / Multi-step": "Basic",
    },
    score: 76,
    summary: "OpenAI's cheapest model ($0.05/$0.40) with caching and 50% batch pricing.",
    tradeOff: "Best for classification, extraction, and simple formatting only.",
    source: "https://developers.openai.com/api/docs/pricing",
  },
};

const qualityRank: Record<QualityLevel, number> = {
  Basic: 1,
  Standard: 2,
  High: 3,
};

export function normalizeQuality(quality: string): QualityLevel | null {
  const normalized = quality.toLowerCase().trim();
  if (
    normalized === "high" ||
    normalized === "frontier" ||
    normalized === "must stay frontier"
  ) {
    return "High";
  }
  if (
    normalized === "standard" ||
    normalized === "medium" ||
    normalized === "good enough is fine"
  ) {
    return "Standard";
  }
  if (
    normalized === "basic" ||
    normalized === "low" ||
    normalized === "cheapest" ||
    normalized === "cheapest that works"
  ) {
    return "Basic";
  }
  return null;
}

export function formatQualityLabel(quality: string): string {
  const normalized = normalizeQuality(quality);
  if (normalized === "High") return "Must stay frontier";
  if (normalized === "Standard") return "Good enough is fine";
  if (normalized === "Basic") return "Cheapest that works";
  return quality;
}

export function normalizeTask(task: string): CanonicalTaskType | null {
  const normalized = task.toLowerCase().trim();

  if (
    normalized.includes("agent") ||
    normalized.includes("multi-step") ||
    normalized.includes("multistep") ||
    normalized.includes("workflow") ||
    normalized.includes("tool")
  ) {
    return "Agentic / Multi-step";
  }

  if (
    normalized.includes("rag") ||
    normalized.includes("q&a") ||
    normalized.includes("qa") ||
    normalized.includes("retrieval") ||
    normalized.includes("knowledge")
  ) {
    return "RAG / Q&A";
  }

  if (
    normalized.includes("code") ||
    normalized.includes("debug") ||
    normalized.includes("programming") ||
    normalized.includes("review")
  ) {
    return "Code Generation";
  }

  if (
    normalized.includes("classif") ||
    normalized.includes("extract") ||
    normalized.includes("tag") ||
    normalized.includes("triage") ||
    normalized.includes("label") ||
    normalized.includes("pars")
  ) {
    return "Classification / Extraction";
  }

  if (normalized.includes("summar")) {
    return "Summarization";
  }

  if (
    normalized.includes("chat") ||
    normalized.includes("conversation") ||
    normalized.includes("support") ||
    normalized.includes("assistant") ||
    normalized.includes("bot") ||
    normalized === "other"
  ) {
    return "Chat / Conversation";
  }

  return null;
}

// Estimated share of easy requests that a routing gateway can safely send
// to a small model when the primary workload runs on a flagship or mid-tier model.
export function getRoutingAssumption(task: string): {
  easyShare: number;
  rationale: string;
} {
  const canonical = normalizeTask(task);
  switch (canonical) {
    case "Classification / Extraction":
      return {
        easyShare: 0.7,
        rationale:
          "70% routed to a small model: deterministic labels and simple field extraction rarely need frontier reasoning.",
      };
    case "Chat / Conversation":
      return {
        easyShare: 0.45,
        rationale:
          "45% routed to a small model: greetings, FAQs, and status lookups can skip frontier models; edge cases escalate.",
      };
    case "RAG / Q&A":
      return {
        easyShare: 0.4,
        rationale:
          "40% routed to a small model: direct fact lookups with high retrieval confidence stay cheap; synthesis stays frontier.",
      };
    case "Summarization":
      return {
        easyShare: 0.5,
        rationale:
          "50% routed to a small model: short, single-document digests require less capacity than cross-doc synthesis.",
      };
    case "Code Generation":
      return {
        easyShare: 0.25,
        rationale:
          "25% routed to a small model: boilerplate, formatting, and docstrings route down; refactors and bugs stay frontier.",
      };
    case "Agentic / Multi-step":
      return {
        easyShare: 0.2,
        rationale:
          "20% routed to a small model: conservative split because early routing errors compound across tool steps.",
      };
    default:
      return {
        easyShare: 0.3,
        rationale:
          "30% conservative default routed to a small model pending eval calibration.",
      };
  }
}

export function getModelCapability(model: string): ModelCapability | null {
  return modelCapabilities[model] ?? null;
}

export function getModelSuitability(
  model: string,
  task: string,
  quality: string
): SuitabilityResult {
  const capability = modelCapabilities[model];

  if (!capability) {
    return {
      suitable: false,
      score: 0,
      tier: "Basic",
      reason: "No suitability data is available for this model.",
      tradeOff: "Not evaluated in this catalog.",
      source: "",
    };
  }

  const rate = pricing[model];
  if (!rate || rate.modelStatus === "deprecated") {
    return {
      suitable: false,
      score: capability.score,
      tier: "Basic",
      reason: "This model is unavailable or deprecated.",
      tradeOff: "Avoid migrating new workloads onto deprecated SKUs.",
      source: capability.source,
    };
  }

  const normalizedTask = normalizeTask(task);
  if (!normalizedTask) {
    return {
      suitable: false,
      score: capability.score,
      tier: "Basic",
      reason: "Task type could not be mapped to a benchmark category.",
      tradeOff: "Pick one of the six standard task types for recommendations.",
      source: capability.source,
    };
  }

  const requestedQuality = normalizeQuality(quality);
  if (!requestedQuality) {
    return {
      suitable: false,
      score: capability.score,
      tier: capability.taskTiers[normalizedTask],
      reason: "Unknown quality requirement.",
      tradeOff: "",
      source: capability.source,
    };
  }

  const availableQuality = capability.taskTiers[normalizedTask];
  if (qualityRank[availableQuality] < qualityRank[requestedQuality]) {
    return {
      suitable: false,
      score: capability.score,
      tier: availableQuality,
      reason: `Tier is ${formatQualityLabel(availableQuality)} for ${normalizedTask}, below ${formatQualityLabel(requestedQuality)}.`,
      tradeOff: capability.tradeOff,
      source: capability.source,
    };
  }

  return {
    suitable: true,
    score: capability.score,
    tier: availableQuality,
    reason: capability.summary,
    tradeOff: capability.tradeOff,
    source: capability.source,
  };
}
