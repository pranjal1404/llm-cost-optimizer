
import { pricing } from "./pricing";

export type Workload = {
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

  // Advanced pricing inputs (optional for backward compatibility)
  cacheWritePercent?: string;
  cacheDuration?: "5m" | "1h";
  cacheStorageHours?: string;
  cacheStorageTokens?: string;
  peakPercent?: string;
};

export type CostResult = {
  inputCost: number;
  outputCost: number;
  currentCost: number;
  optimizedCost: number;
  savings: number;
  cacheHitCost: number;
  cacheWriteCost: number;
  cacheStorageCost: number;
};

function readNumber(
  field: string,
  value: string | undefined,
  defaultValue = 0
): number {
  if (value === undefined) {
    return defaultValue;
  }

  if (value.trim() === "") {
    throw new Error(`${field} cannot be empty.`);
  }

  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    throw new Error(`${field} must be a valid non-negative number.`);
  }

  return number;
}

function weightedRate(
  standardRate: number,
  peakRate: number | undefined,
  peakPercent: number
): number {
  if (peakPercent === 0 || peakRate === undefined) {
    return standardRate;
  }

  return (
    standardRate * (1 - peakPercent / 100) +
    peakRate * (peakPercent / 100)
  );
}

export function calculateCost(workload: Workload): CostResult {
  const rate = pricing[workload.model];

  if (!rate) {
    throw new Error(`Pricing unavailable for model: ${workload.model}`);
  }

  if (rate.provider !== workload.provider) {
    throw new Error(
      `Provider mismatch: ${workload.model} belongs to ${rate.provider}.`
    );
  }

  const requests = readNumber("requests", workload.requests);
  const inputTokens = readNumber("inputTokens", workload.inputTokens);
  const outputTokens = readNumber("outputTokens", workload.outputTokens);

  const requestedCachePercent = readNumber("cache", workload.cache);
  const requestedBatchPercent = readNumber("batch", workload.batch);

  const requestedCacheWritePercent = readNumber(
    "cacheWritePercent",
    workload.cacheWritePercent
  );

  const cacheStorageHours = readNumber(
    "cacheStorageHours",
    workload.cacheStorageHours
  );

  const cacheStorageTokens = readNumber(
    "cacheStorageTokens",
    workload.cacheStorageTokens
  );

  const requestedPeakPercent = readNumber(
    "peakPercent",
    workload.peakPercent
  );

  const numericFields = [
    requests,
    inputTokens,
    outputTokens,
  ];

  if (numericFields.some((value) => !Number.isInteger(value))) {
    throw new Error("Requests and token counts must be whole numbers.");
  }

  if (!Number.isInteger(cacheStorageTokens)) {
    throw new Error("Cache storage tokens must be a whole number.");
  }

  if (requests <= 0) {
    throw new Error("Requests must be greater than zero.");
  }

  const percentages = [
    requestedCachePercent,
    requestedBatchPercent,
    requestedCacheWritePercent,
    requestedPeakPercent,
  ];

  if (percentages.some((value) => value > 100)) {
    throw new Error("Percentages cannot exceed 100.");
  }

  if (
    requestedCachePercent + requestedCacheWritePercent >
    100
  ) {
    throw new Error(
      "Cache hit and cache write percentages cannot add up to more than 100%."
    );
  }

  const totalInput = requests * inputTokens;
  const totalOutput = requests * outputTokens;

  // Disable unsupported optimizations.
  const cachePercent = rate.supportsCaching
    ? requestedCachePercent
    : 0;

  const batchPercent = rate.supportsBatch
    ? requestedBatchPercent
    : 0;

  const cacheWritePercent =
    rate.cacheWrite5m !== undefined &&
    rate.cacheWrite1h !== undefined
      ? requestedCacheWritePercent
      : 0;

  if (requestedCacheWritePercent > 0 && cacheWritePercent === 0) {
    throw new Error(
      "This model does not support separately priced cache writes."
    );
  }

  if (
    requestedPeakPercent > 0 &&
    rate.peak === undefined
  ) {
    throw new Error(
      "Peak-hour pricing is not available for this model."
    );
  }

  if (
    (cacheStorageHours > 0 || cacheStorageTokens > 0) &&
    rate.cacheStoragePerMillionTokensPerHour === undefined
  ) {
    throw new Error(
      "Cache storage pricing is not available for this model."
    );
  }

  if (
    (cacheStorageHours === 0 && cacheStorageTokens > 0) ||
    (cacheStorageHours > 0 && cacheStorageTokens === 0)
  ) {
    throw new Error(
      "Enter both cache storage tokens and storage hours."
    );
  }

  // Apply peak/off-peak weighted pricing.
  const inputRate = weightedRate(
    rate.input,
    rate.peak?.input,
    requestedPeakPercent
  );

  const outputRate = weightedRate(
    rate.output,
    rate.peak?.output,
    requestedPeakPercent
  );

  const cachedRate = weightedRate(
    rate.cachedInput,
    rate.peak?.cachedInput,
    requestedPeakPercent
  );

  // Current cost is the baseline without optimizations.
  const inputCost = (totalInput / 1_000_000) * inputRate;
  const outputCost = (totalOutput / 1_000_000) * outputRate;
  const currentCost = inputCost + outputCost;

  // Split input tokens into cache hits, cache writes and normal input.
  const cacheHitTokens = totalInput * (cachePercent / 100);
  const cacheWriteTokens = totalInput * (cacheWritePercent / 100);

  const normalInputTokens =
    totalInput - cacheHitTokens - cacheWriteTokens;

  // Split each input category into batch and non-batch usage.
  const batchFraction = batchPercent / 100;
  const normalFraction = 1 - batchFraction;

  const batchCacheHitTokens = cacheHitTokens * batchFraction;
  const normalCacheHitTokens = cacheHitTokens * normalFraction;

  const batchCacheWriteTokens = cacheWriteTokens * batchFraction;
  const normalCacheWriteTokens = cacheWriteTokens * normalFraction;

  const batchNormalInputTokens = normalInputTokens * batchFraction;
  const normalNormalInputTokens = normalInputTokens * normalFraction;

  // Batch cache-hit pricing.
  const batchCachedRate =
    rate.batchCachedInput ?? rate.batchInput;

  // Batch cache-write pricing.
  const cacheDuration = workload.cacheDuration ?? "5m";

  const standardCacheWriteRate =
    cacheDuration === "1h"
      ? rate.cacheWrite1h
      : rate.cacheWrite5m;

  const batchCacheWriteRate =
    cacheDuration === "1h"
      ? rate.batchCacheWrite1h
      : rate.batchCacheWrite5m;

  const cacheHitCost =
    (normalCacheHitTokens / 1_000_000) * cachedRate +
    (batchCacheHitTokens / 1_000_000) * batchCachedRate;

  const cacheWriteCost =
    (normalCacheWriteTokens / 1_000_000) *
      (standardCacheWriteRate ?? rate.input) +
    (batchCacheWriteTokens / 1_000_000) *
      (batchCacheWriteRate ?? rate.batchInput);

  const normalInputCost =
    (normalNormalInputTokens / 1_000_000) * inputRate +
    (batchNormalInputTokens / 1_000_000) * rate.batchInput;

  // Output tokens receive batch pricing where eligible.
  const batchOutputTokens = totalOutput * batchFraction;
  const normalOutputTokens = totalOutput - batchOutputTokens;

  const optimizedOutputCost =
    (normalOutputTokens / 1_000_000) * outputRate +
    (batchOutputTokens / 1_000_000) * rate.batchOutput;

  // Explicit cache storage charges, where supported.
  const cacheStorageCost =
    rate.cacheStoragePerMillionTokensPerHour !== undefined
      ? (cacheStorageTokens / 1_000_000) *
        cacheStorageHours *
        rate.cacheStoragePerMillionTokensPerHour
      : 0;

  const optimizedInputCost =
    cacheHitCost + cacheWriteCost + normalInputCost;

  const optimizedCost =
    optimizedInputCost +
    optimizedOutputCost +
    cacheStorageCost;

  const savings = currentCost - optimizedCost;

  return {
    inputCost,
    outputCost,
    currentCost,
    optimizedCost,
    savings,
    cacheHitCost,
    cacheWriteCost,
    cacheStorageCost,
  };
}
