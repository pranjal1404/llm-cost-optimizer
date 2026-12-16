
export type ModelPricing = {
  provider:
    | "OpenAI"
    | "Anthropic"
    | "Google Gemini"
    | "Mistral"
    | "DeepSeek"
    | "Together AI";

  input: number;
  output: number;
  cachedInput: number;
  batchInput: number;
  batchOutput: number;

  // Optional provider-specific cache charges
  cacheWrite5m?: number;
  cacheWrite1h?: number;
  cacheStoragePerMillionTokensPerHour?: number;

  // Optional peak-hour pricing
  peak?: {
    input: number;
    output: number;
    cachedInput: number;
  };

  // Pricing capabilities and status
  supportsCaching?: boolean;
  supportsBatch?: boolean;
  modelStatus?: "active" | "deprecated";

  currency: "USD";
  unit: "per-million-tokens";
  source: string;
  lastVerified?: string;
};

export const pricing: Record<string, ModelPricing> = {
  // OPENAI
  "gpt-5.4-mini": {
    provider: "OpenAI",
    input: 0.75,
    output: 4.5,
    cachedInput: 0.075,
    batchInput: 0.375,
    batchOutput: 2.25,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://developers.openai.com/api/docs/pricing",
  },

  "gpt-5.2": {
    provider: "OpenAI",
    input: 1.75,
    output: 14,
    cachedInput: 0.175,
    batchInput: 0.875,
    batchOutput: 7,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://developers.openai.com/api/docs/pricing",
  },

  "gpt-4.1-mini": {
    provider: "OpenAI",
    input: 0.4,
    output: 1.6,
    cachedInput: 0.1,
    batchInput: 0.2,
    batchOutput: 0.8,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://developers.openai.com/api/docs/pricing",
    modelStatus: "deprecated",
  },

  // ANTHROPIC
  "claude-sonnet-4-6": {
    provider: "Anthropic",
    input: 3,
    output: 15,
    cachedInput: 0.3,
    batchInput: 1.5,
    batchOutput: 7.5,
    cacheWrite5m: 3.75,
    cacheWrite1h: 6,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  "claude-haiku-4-5": {
    provider: "Anthropic",
    input: 1,
    output: 5,
    cachedInput: 0.1,
    batchInput: 0.5,
    batchOutput: 2.5,
    cacheWrite5m: 1.25,
    cacheWrite1h: 2,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  "claude-opus-4-7": {
    provider: "Anthropic",
    input: 5,
    output: 25,
    cachedInput: 0.5,
    batchInput: 2.5,
    batchOutput: 12.5,
    cacheWrite5m: 6.25,
    cacheWrite1h: 10,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
  },

  // GOOGLE GEMINI
  "gemini-3.5-flash-lite": {
    provider: "Google Gemini",
    input: 0.3,
    output: 2.5,
    cachedInput: 0.03,
    batchInput: 0.15,
    batchOutput: 1.25,
    cacheStoragePerMillionTokensPerHour: 1,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  "gemini-2.5-flash-lite": {
    provider: "Google Gemini",
    input: 0.1,
    output: 0.4,
    cachedInput: 0.01,
    batchInput: 0.05,
    batchOutput: 0.2,
    cacheStoragePerMillionTokensPerHour: 1,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  "gemini-2.5-pro": {
    provider: "Google Gemini",
    input: 1.25,
    output: 10,
    cachedInput: 0.125,
    batchInput: 0.625,
    batchOutput: 5,
    cacheStoragePerMillionTokensPerHour: 1,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  // MISTRAL
  "mistral-small-4": {
    provider: "Mistral",
    input: 0.15,
    output: 0.6,
    cachedInput: 0.15,
    batchInput: 0.15,
    batchOutput: 0.6,
    supportsCaching: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://docs.mistral.ai/inference/pricing",
  },

  "mistral-large-4": {
    provider: "Mistral",
    input: 0.7,
    output: 2.1,
    cachedInput: 0.07,
    batchInput: 0.7,
    batchOutput: 2.1,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://docs.mistral.ai/inference/pricing",
  },

  // DEEPSEEK
  "deepseek-flash": {
    provider: "DeepSeek",
    input: 0.15,
    output: 0.6,
    cachedInput: 0.003,
    batchInput: 0.15,
    batchOutput: 0.6,
    peak: {
      input: 0.3,
      output: 1.2,
      cachedInput: 0.006,
    },
    supportsBatch: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
  },

  "deepseek-v4-pro": {
    provider: "DeepSeek",
    input: 0.66,
    output: 1.98,
    cachedInput: 0.022,
    batchInput: 0.66,
    batchOutput: 1.98,
    peak: {
      input: 1.32,
      output: 3.96,
      cachedInput: 0.044,
    },
    supportsBatch: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
  },

  // TOGETHER AI
  "Qwen/Qwen3.8-Flash": {
    provider: "Together AI",
    input: 0.15,
    output: 0.47,
    cachedInput: 0.15,
    batchInput: 0.15,
    batchOutput: 0.47,
    supportsCaching: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://www.together.ai/models/qwen3-8-flash",
  },

  "MiniMaxAI/MiniMax-M3.1": {
    provider: "Together AI",
    input: 0.15,
    output: 0.6,
    cachedInput: 0.015,
    batchInput: 0.15,
    batchOutput: 0.6,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://www.together.ai/pricing",
  },
};
