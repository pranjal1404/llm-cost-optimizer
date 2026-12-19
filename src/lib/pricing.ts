export type ModelTier = "flagship" | "mid" | "small";

export type ProviderName =
  | "OpenAI"
  | "Anthropic"
  | "Google Gemini"
  | "Mistral"
  | "DeepSeek"
  | "Together AI";

export type ModelPricing = {
  provider: ProviderName;
  displayName: string;
  tier: ModelTier;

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

const verifiedDate = "2026-12-19";

export const pricing: Record<string, ModelPricing> = {
  // OPENAI
  "gpt-5.2": {
    provider: "OpenAI",
    displayName: "GPT-5.2",
    tier: "flagship",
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
    lastVerified: "2026-12-17",
  },

  "gpt-5.4-mini": {
    provider: "OpenAI",
    displayName: "GPT-5.4 mini",
    tier: "mid",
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
    lastVerified: "2026-12-17",
  },

  "gpt-5-nano": {
    provider: "OpenAI",
    displayName: "GPT-5 nano",
    tier: "small",
    input: 0.05,
    output: 0.4,
    cachedInput: 0.005,
    batchInput: 0.025,
    batchOutput: 0.2,
    batchCachedInput: 0.0025,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://developers.openai.com/api/docs/pricing",
    lastVerified: verifiedDate,
  },

  "gpt-4.1-mini": {
    provider: "OpenAI",
    displayName: "GPT-4.1 mini (legacy)",
    tier: "small",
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
    lastVerified: "2026-12-17",
  },

  // ANTHROPIC
  "claude-opus-4-7": {
    provider: "Anthropic",
    displayName: "Claude Opus 4.7",
    tier: "flagship",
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
    lastVerified: "2026-12-17",
  },

  "claude-sonnet-4-6": {
    provider: "Anthropic",
    displayName: "Claude Sonnet 4.6",
    tier: "mid",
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
    lastVerified: "2026-12-17",
  },

  "claude-haiku-4-5": {
    provider: "Anthropic",
    displayName: "Claude Haiku 4.5",
    tier: "small",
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
    lastVerified: "2026-12-17",
  },

  // GOOGLE GEMINI
  "gemini-3.1-pro": {
    provider: "Google Gemini",
    displayName: "Gemini 3.1 Pro",
    tier: "flagship",
    input: 2,
    output: 12,
    cachedInput: 0.2,
    batchInput: 1,
    batchOutput: 6,
    batchCachedInput: 0.1,
    cacheStoragePerMillionTokensPerHour: 1,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: verifiedDate,
  },

  "gemini-3.6-flash": {
    provider: "Google Gemini",
    displayName: "Gemini 3.6 Flash",
    tier: "mid",
    input: 0.75,
    output: 3.75,
    cachedInput: 0.075,
    batchInput: 0.375,
    batchOutput: 1.875,
    batchCachedInput: 0.0375,
    cacheStoragePerMillionTokensPerHour: 0.5,
    supportsCaching: true,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    lastVerified: verifiedDate,
  },

  "gemini-3.5-flash-lite": {
    provider: "Google Gemini",
    displayName: "Gemini 3.5 Flash-Lite",
    tier: "small",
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
    lastVerified: "2026-12-17",
  },

  "gemini-2.5-flash-lite": {
    provider: "Google Gemini",
    displayName: "Gemini 2.5 Flash-Lite (legacy)",
    tier: "small",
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
    lastVerified: "2026-12-17",
  },

  // MISTRAL
  "mistral-medium-3.5": {
    provider: "Mistral",
    displayName: "Mistral Medium 3.5",
    tier: "flagship",
    input: 1.5,
    output: 7.5,
    cachedInput: 1.5,
    batchInput: 0.75,
    batchOutput: 3.75,
    supportsCaching: false,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://docs.mistral.ai/inference/pricing",
    lastVerified: verifiedDate,
  },

  "mistral-large-4": {
    provider: "Mistral",
    displayName: "Mistral Large 4",
    tier: "mid",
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
    lastVerified: "2026-12-17",
  },

  "mistral-small-4": {
    provider: "Mistral",
    displayName: "Mistral Small 4",
    tier: "small",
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
    lastVerified: "2026-12-17",
  },

  // DEEPSEEK (unified two-tier lineup: legacy chat/reasoner retired)
  "deepseek-v4-pro": {
    provider: "DeepSeek",
    displayName: "DeepSeek V4 Pro",
    tier: "flagship",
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
    lastVerified: "2026-12-17",
  },

  "deepseek-flash": {
    provider: "DeepSeek",
    displayName: "DeepSeek Flash",
    tier: "small",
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
    lastVerified: "2026-12-17",
  },

  // TOGETHER AI (Open-weight hosted models)
  "meta-llama/Llama-3.3-70B-Instruct": {
    provider: "Together AI",
    displayName: "Llama 3.3 70B Instruct",
    tier: "flagship",
    input: 1.04,
    output: 1.04,
    cachedInput: 1.04,
    batchInput: 0.52,
    batchOutput: 0.52,
    supportsCaching: false,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://www.together.ai/pricing",
    lastVerified: verifiedDate,
  },

  "MiniMaxAI/MiniMax-M3.1": {
    provider: "Together AI",
    displayName: "MiniMax M3.1",
    tier: "mid",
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
    lastVerified: "2026-12-17",
  },

  "Qwen/Qwen3.8-Flash": {
    provider: "Together AI",
    displayName: "Qwen 3.8 Flash",
    tier: "small",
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
    lastVerified: "2026-12-17",
  },

  "meta-llama/Llama-3.1-8B-Instruct-Turbo": {
    provider: "Together AI",
    displayName: "Llama 3.1 8B Turbo",
    tier: "small",
    input: 0.18,
    output: 0.18,
    cachedInput: 0.18,
    batchInput: 0.09,
    batchOutput: 0.09,
    supportsCaching: false,
    supportsBatch: true,
    currency: "USD",
    unit: "per-million-tokens",
    source: "https://www.together.ai/pricing",
    lastVerified: verifiedDate,
  },
};

export const PROVIDERS: ProviderName[] = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Together AI",
];
