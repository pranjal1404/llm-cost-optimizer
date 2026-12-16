
export type ModelPricing = {
  provider:
    | "OpenAI"
    | "Anthropic"
    | "Google Gemini"
    | "Mistral"
    | "DeepSeek"
    | "Together AI";

  // Standard prices per million tokens
  input: number;
  output: number;
  cachedInput: number;

  // Batch prices per million tokens
  batchInput: number;
  batchOutput: number;
  batchCachedInput?: number;

  // Provider-specific cache write prices
  cacheWrite5m?: number;
  cacheWrite1h?: number;
  batchCacheWrite5m?: number;
  batchCacheWrite1h?: number;

  // Explicit cache storage, charged per million tokens per hour
  cacheStoragePerMillionTokensPerHour?: number;

  // Peak-hour pricing
  peak?: {
    input: number;
    output: number;
    cachedInput: number;
  };

  supportsCaching: boolean;
  supportsBatch: boolean;
  modelStatus?: "active" | "deprecated";

  currency: "USD";
  unit: "per-million-tokens";
  source: string;
  lastVerified: string;
};

const verifiedDate = "2026-12-17";

export const pricing: Record<string, ModelPricing> = {
  // OPENAI
  "gpt-5.4-mini": {
    provider: "OpenAI",
    input: 0.75,
    output: 4.5,
    cachedInput: 0.075,
    batchInput: 0.375,
    batchOutput: 2.25,
    batchCachedInput: 0.0375,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://developers.openai.com/api/docs/pricing",
    lastVerified: verifiedDate,
  },

  "gpt-5.2": {
    provider: "OpenAI",
    input: 1.75,
    output: 14,
    cachedInput: 0.175,
    batchInput: 0.875,
    batchOutput: 7,
    batchCachedInput: 0.0875,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://developers.openai.com/api/docs/pricing",
    lastVerified: verifiedDate,
  },

  "gpt-4.1-mini": {
    provider: "OpenAI",
    input: 0.4,
    output: 1.6,
    cachedInput: 0.1,
    batchInput: 0.2,
    batchOutput: 0.8,
    supportsCaching: true,
    supportsBatch: true,
    modelStatus: "deprecated",
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://developers.openai.com/api/docs/pricing",
    lastVerified: verifiedDate,
  },

  // ANTHROPIC
  "claude-sonnet-4-6": {
    provider: "Anthropic",
    input: 3,
    output: 15,
    cachedInput: 0.3,
    batchInput: 1.5,
    batchOutput: 7.5,
    batchCachedInput: 0.15,
    cacheWrite5m: 3.75,
    cacheWrite1h: 6,
    batchCacheWrite5m: 1.875,
    batchCacheWrite1h: 3,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    lastVerified: verifiedDate,
  },

  "claude-haiku-4-5": {
    provider: "Anthropic",
    input: 1,
    output: 5,
    cachedInput: 0.1,
    batchInput: 0.5,
    batchOutput: 2.5,
    batchCachedInput: 0.05,
    cacheWrite5m: 1.25,
    cacheWrite1h: 2,
    batchCacheWrite5m: 0.625,
    batchCacheWrite1h: 1,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    lastVerified: verifiedDate,
  },

  "claude-opus-4-7": {
    provider: "Anthropic",
    input: 5,
    output: 25,
    cachedInput: 0.5,
    batchInput: 2.5,
    batchOutput: 12.5,
    batchCachedInput: 0.25,
    cacheWrite5m: 6.25,
    cacheWrite1h: 10,
    batchCacheWrite5m: 3.125,
    batchCacheWrite1h: 5,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    lastVerified: verifiedDate,
  },

  // GOOGLE GEMINI
  "gemini-3.5-flash-lite": {
    provider: "Google Gemini",
    input: 0.3,
    output: 2.5,
    cachedInput: 0.03,
    batchInput: 0.15,
    batchOutput: 1.25,
    batchCachedInput: 0.015,
    cacheStoragePerMillionTokensPerHour: 1,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: verifiedDate,
  },

  "gemini-2.5-flash-lite": {
    provider: "Google Gemini",
    input: 0.1,
    output: 0.4,
    cachedInput: 0.01,
    batchInput: 0.05,
    batchOutput: 0.2,
    batchCachedInput: 0.005,
    cacheStoragePerMillionTokensPerHour: 1,
    supportsCaching: true,
    supportsBatch: true,
    modelStatus: "deprecated",
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: verifiedDate,
  },

  // MISTRAL
  "mistral-small-4": {
    provider: "Mistral",
    input: 0.15,
    output: 0.6,
    cachedInput: 0.15,
    batchInput: 0.075,
    batchOutput: 0.3,
    supportsCaching: false,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://docs.mistral.ai/inference/pricing",
    lastVerified: verifiedDate,
  },

  "mistral-large-4": {
    provider: "Mistral",
    input: 0.7,
    output: 2.1,
    cachedInput: 0.07,
    batchInput: 0.35,
    batchOutput: 1.05,
    batchCachedInput: 0.035,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://docs.mistral.ai/inference/pricing",
    lastVerified: verifiedDate,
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
    supportsCaching: true,
    supportsBatch: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerified: verifiedDate,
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
    supportsCaching: true,
    supportsBatch: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
    lastVerified: verifiedDate,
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
    supportsBatch: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://www.together.ai/models/qwen3-8-flash",
    lastVerified: verifiedDate,
  },

  "MiniMaxAI/MiniMax-M3.1": {
    provider: "Together AI",
    input: 0.15,
    output: 0.6,
    cachedInput: 0.015,
    batchInput: 0.15,
    batchOutput: 0.6,
    supportsCaching: true,
    supportsBatch: false,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://www.together.ai/pricing",
    lastVerified: verifiedDate,
  },
};
