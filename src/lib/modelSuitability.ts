
import { pricing } from "./pricing";

export type TaskType =
  | "Chat / Conversation"
  | "Code Generation"
  | "Summarization"
  | "Classification"
  | "Data Extraction"
  | "Other";

export type QualityLevel = "Basic" | "Standard" | "High";

export type SuitabilityResult = {
  suitable: boolean;
  score: number;
  reason: string;
};

const modelCapabilities: Record<
  string,
  {
    tasks: TaskType[];
    quality: QualityLevel;
    score: number;
  }
> = {
  "gpt-5.4-mini": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "High",
    score: 90,
  },
  "gpt-5.2": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "High",
    score: 95,
  },
  "claude-sonnet-4-6": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "High",
    score: 94,
  },
  "claude-haiku-4-5": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "Standard",
    score: 84,
  },
  "claude-opus-4-7": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "High",
    score: 98,
  },
  "gemini-3.5-flash-lite": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "Standard",
    score: 85,
  },
  "gemini-2.5-flash-lite": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "Standard",
    score: 80,
  },
  "gemini-2.5-pro": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "High",
    score: 92,
  },
  "mistral-small-4": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "Standard",
    score: 82,
  },
  "mistral-large-4": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "High",
    score: 90,
  },
  "deepseek-flash": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "Standard",
    score: 84,
  },
  "deepseek-v4-pro": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "High",
    score: 93,
  },
  "Qwen/Qwen3.8-Flash": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "Standard",
    score: 82,
  },
  "MiniMaxAI/MiniMax-M3.1": {
    tasks: ["Chat / Conversation", "Code Generation", "Summarization", "Classification", "Data Extraction", "Other"],
    quality: "Standard",
    score: 84,
  },
};

const qualityRank: Record<QualityLevel, number> = {
  Basic: 1,
  Standard: 2,
  High: 3,
};

function normalizeTask(task: string): TaskType | null {
  const normalized = task.toLowerCase().trim();

  if (
    normalized.includes("code") ||
    normalized.includes("debug") ||
    normalized.includes("programming")
  ) {
    return "Code Generation";
  }

  if (
    normalized.includes("chat") ||
    normalized.includes("conversation") ||
    normalized.includes("support")
  ) {
    return "Chat / Conversation";
  }

  if (normalized.includes("summariz")) {
    return "Summarization";
  }

  if (normalized.includes("classif")) {
    return "Classification";
  }

  if (
    normalized.includes("extract") ||
    normalized.includes("extraction")
  ) {
    return "Data Extraction";
  }

  if (normalized === "other") {
    return "Other";
  }

  return null;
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
      reason: "No suitability data is available for this model.",
    };
  }

  if (!pricing[model] || pricing[model].modelStatus === "deprecated") {
    return {
      suitable: false,
      score: capability.score,
      reason: "This model is unavailable or deprecated.",
    };
  }

  const normalizedTask = normalizeTask(task);

  if (!normalizedTask || !capability.tasks.includes(normalizedTask)) {
    return {
      suitable: false,
      score: capability.score,
      reason: "This model has not been assessed for this task.",
    };
  }

  const requestedQuality = qualityRank[quality as QualityLevel];
  const availableQuality = qualityRank[capability.quality];

  if (!requestedQuality) {
    return {
      suitable: false,
      score: capability.score,
      reason: "Unknown quality requirement.",
    };
  }

  if (availableQuality < requestedQuality) {
    return {
      suitable: false,
      score: capability.score,
      reason: `Estimated quality tier is ${capability.quality}, below the requested ${quality} tier.`,
    };
  }

  return {
    suitable: true,
    score: capability.score,
    reason:
      "Passes preliminary task and quality filters. Validate with real outputs.",
  };
}
