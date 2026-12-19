import { pricing } from "./pricing";
import {
  formatQualityLabel,
  getModelSuitability,
  getRoutingAssumption,
} from "./modelSuitability";

export const METERLINE_COMMITTED_DISCOUNT = 0.2; // Flat 20% off list price (per assignment brief)

export type Workload = {
  id: number;
  name?: string;
  provider: string;
  model: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  task: string;
  quality: string;
  cache: string;
  batch: string;
  cacheWritePercent?: string;
  cacheDuration?: "5m" | "1h";
  cacheStorageHours?: string;
  cacheStorageTokens?: string;
  peakPercent?: string;
  inferredFields?: string[];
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

export type LeverBreakdown = {
  /** Baseline monthly list spend on the current model with no levers. */
  baselineCost: number;
  /** Target model after downgrade evaluation (may equal current model). */
  targetModel: string;
  targetProvider: string;
  /** Small model used for routing simulation, if applicable. */
  routingModel: string | null;
  routingShare: number;
  routingRationale: string;

  /** Step 1: Model downgrade savings at list price (no caching/batch on old model). */
  downgradeSavings: number;
  /** Step 2: Prompt caching savings applied ONLY on the target model. */
  cachingSavings: number;
  /** Step 3: Batch pricing savings applied ONLY on the target model after caching. */
  batchSavings: number;
  /** Step 4: Routing savings if easy requests shift to a small model (0 if target is already cheapest). */
  routingSavings: number;
  /** Total self-serve monthly savings (strictly equals baseline - selfServeOptimizedCost). */
  totalSelfServeSavings: number;
  /** Monthly cost after downgrade + caching + batch + routing (before Meterline). */
  selfServeOptimizedCost: number;

  /** Step 5 (optional add-on): Meterline flat 20% committed capacity discount off remaining spend. */
  meterlineDiscountSavings: number;
  /** Monthly cost after Meterline 20% committed capacity add-on. */
  withMeterlineCost: number;
  /** One-sentence deterministic explanation of the recommended move. */
  reason: string;
};

export type AggregateTotals = {
  currentCost: number;
  optimizedCost: number;
  savings: number;
  annualSavings: number;
  savingsPercentage: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  meterlineDiscountSavings: number;
  withMeterlineCost: number;
};

function readNumber(
  field: string,
  value: string | undefined,
  defaultValue = 0
): number {
  if (value === undefined) return defaultValue;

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

  if (![requests, inputTokens, outputTokens].every(Number.isInteger)) {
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

  if (requestedCachePercent + requestedCacheWritePercent > 100) {
    throw new Error(
      "Cache hit and cache write percentages cannot add up to more than 100%."
    );
  }

  // Ignore optimizations unsupported by the selected model.
  const cachePercent = rate.supportsCaching ? requestedCachePercent : 0;
  const batchPercent = rate.supportsBatch ? requestedBatchPercent : 0;

  const cacheWritePercent =
    rate.cacheWrite5m !== undefined && rate.cacheWrite1h !== undefined
      ? requestedCacheWritePercent
      : 0;

  if (requestedCacheWritePercent > 0 && cacheWritePercent === 0) {
    throw new Error(
      "This model does not support separately priced cache writes."
    );
  }

  if (requestedPeakPercent > 0 && rate.peak === undefined) {
    throw new Error("Peak-hour pricing is not available for this model.");
  }

  if (
    (cacheStorageHours > 0 || cacheStorageTokens > 0) &&
    rate.cacheStoragePerMillionTokensPerHour === undefined
  ) {
    throw new Error("Cache storage pricing is not available for this model.");
  }

  if (
    (cacheStorageHours === 0 && cacheStorageTokens > 0) ||
    (cacheStorageHours > 0 && cacheStorageTokens === 0)
  ) {
    throw new Error("Enter both cache storage tokens and storage hours.");
  }

  const totalInput = requests * inputTokens;
  const totalOutput = requests * outputTokens;

  // Weighted peak and off-peak pricing.
  const inputRate = weightedRate(rate.input, rate.peak?.input, requestedPeakPercent);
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

  // Baseline cost without caching or batch discounts.
  const inputCost = (totalInput / 1_000_000) * inputRate;
  const outputCost = (totalOutput / 1_000_000) * outputRate;
  const currentCost = inputCost + outputCost;

  // Split input into cache hits, cache writes and normal input.
  const cacheHitTokens = totalInput * (cachePercent / 100);
  const cacheWriteTokens = totalInput * (cacheWritePercent / 100);
  const normalInputTokens = totalInput - cacheHitTokens - cacheWriteTokens;

  // Split input categories into batch and standard usage.
  const batchFraction = batchPercent / 100;
  const normalFraction = 1 - batchFraction;

  const batchCacheHitTokens = cacheHitTokens * batchFraction;
  const normalCacheHitTokens = cacheHitTokens * normalFraction;

  const batchCacheWriteTokens = cacheWriteTokens * batchFraction;
  const normalCacheWriteTokens = cacheWriteTokens * normalFraction;

  const batchNormalInputTokens = normalInputTokens * batchFraction;
  const normalNormalInputTokens = normalInputTokens * normalFraction;

  const batchCachedRate = rate.batchCachedInput ?? rate.batchInput;

  const cacheDuration = workload.cacheDuration ?? "5m";
  const standardCacheWriteRate =
    cacheDuration === "1h" ? rate.cacheWrite1h : rate.cacheWrite5m;
  const batchCacheWriteRate =
    cacheDuration === "1h" ? rate.batchCacheWrite1h : rate.batchCacheWrite5m;

  const cacheHitCost =
    (normalCacheHitTokens / 1_000_000) * cachedRate +
    (batchCacheHitTokens / 1_000_000) * batchCachedRate;

  const cacheWriteCost =
    (normalCacheWriteTokens / 1_000_000) * (standardCacheWriteRate ?? rate.input) +
    (batchCacheWriteTokens / 1_000_000) * (batchCacheWriteRate ?? rate.batchInput);

  const normalInputCost =
    (normalNormalInputTokens / 1_000_000) * inputRate +
    (batchNormalInputTokens / 1_000_000) * rate.batchInput;

  // Output batch pricing.
  const batchOutputTokens = totalOutput * batchFraction;
  const normalOutputTokens = totalOutput - batchOutputTokens;

  const optimizedOutputCost =
    (normalOutputTokens / 1_000_000) * outputRate +
    (batchOutputTokens / 1_000_000) * rate.batchOutput;

  // Cache storage pricing.
  const cacheStorageCost =
    rate.cacheStoragePerMillionTokensPerHour !== undefined
      ? (cacheStorageTokens / 1_000_000) *
        cacheStorageHours *
        rate.cacheStoragePerMillionTokensPerHour
      : 0;

  const optimizedInputCost = cacheHitCost + cacheWriteCost + normalInputCost;
  const optimizedCost =
    optimizedInputCost + optimizedOutputCost + cacheStorageCost;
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

function buildTargetWorkload(
  base: Workload,
  model: string,
  cacheOverride?: string,
  batchOverride?: string
): Workload {
  const details = pricing[model];
  const isSameModel = model === base.model;

  return {
    ...base,
    model,
    provider: details.provider,
    cache: details.supportsCaching ? (cacheOverride ?? base.cache) : "0",
    batch: details.supportsBatch ? (batchOverride ?? base.batch) : "0",
    cacheWritePercent:
      isSameModel &&
      details.cacheWrite5m !== undefined &&
      details.cacheWrite1h !== undefined
        ? base.cacheWritePercent ?? "0"
        : "0",
    cacheDuration: isSameModel ? base.cacheDuration ?? "5m" : "5m",
    cacheStorageHours:
      isSameModel && details.cacheStoragePerMillionTokensPerHour !== undefined
        ? base.cacheStorageHours ?? "0"
        : "0",
    cacheStorageTokens:
      isSameModel && details.cacheStoragePerMillionTokensPerHour !== undefined
        ? base.cacheStorageTokens ?? "0"
        : "0",
    peakPercent:
      isSameModel && details.peak !== undefined ? base.peakPercent ?? "0" : "0",
  };
}

function findCheapestEligibleModel(
  workload: Workload,
  qualityOverride?: string
): { model: string; provider: string; listCost: number } | null {
  const qualityToUse = qualityOverride ?? workload.quality;
  let best: { model: string; provider: string; listCost: number } | null = null;

  for (const [model, details] of Object.entries(pricing)) {
    if (details.modelStatus === "deprecated") continue;
    const suitability = getModelSuitability(model, workload.task, qualityToUse);
    if (!suitability.suitable) continue;

    const listOnly = calculateCost(buildTargetWorkload(workload, model, "0", "0"));
    if (!best || listOnly.currentCost < best.listCost) {
      best = { model, provider: details.provider, listCost: listOnly.currentCost };
    }
  }

  return best;
}

/**
 * Deterministic, sequential lever attribution that prevents double-counting.
 *
 * Order of operations (each step runs strictly on the remaining balance from the previous step):
 * 1. Model downgrade (list price on current vs. cheapest eligible model)
 * 2. Prompt caching (on the target model, NOT the replaced model)
 * 3. Batch pricing (on the target model after caching)
 * 4. Routing (easy share shifted to cheapest "Basic" small model ONLY when
 *    it beats the target model — never stacks on an already-cheapest line)
 * 5. Meterline committed capacity (optional flat 20% off the remaining spend)
 */
export function calculateLeverBreakdown(workload: Workload): LeverBreakdown {
  const baselineResult = calculateCost(
    buildTargetWorkload(workload, workload.model, "0", "0")
  );
  const baselineCost = baselineResult.currentCost;

  // Step 1: Model downgrade at list price
  const currentListCost = baselineCost;
  const bestEligible = findCheapestEligibleModel(workload);

  const shouldDowngrade =
    bestEligible !== null &&
    bestEligible.model !== workload.model &&
    bestEligible.listCost < currentListCost;

  const targetModel = shouldDowngrade ? bestEligible.model : workload.model;
  const targetProvider = pricing[targetModel].provider;
  const afterDowngradeCost = shouldDowngrade
    ? bestEligible.listCost
    : currentListCost;
  const downgradeSavings = Math.max(0, currentListCost - afterDowngradeCost);

  // Step 2: Prompt caching applied on the TARGET model only (no batch yet)
  const afterCachingResult = calculateCost(
    buildTargetWorkload(workload, targetModel, undefined, "0")
  );
  const afterCachingCost = afterCachingResult.optimizedCost;
  const cachingSavings = Math.max(0, afterDowngradeCost - afterCachingCost);

  // Step 3: Batch pricing applied on the TARGET model after caching
  const afterBatchResult = calculateCost(
    buildTargetWorkload(workload, targetModel, undefined, undefined)
  );
  const afterBatchCost = afterBatchResult.optimizedCost;
  const batchSavings = Math.max(0, afterCachingCost - afterBatchCost);

  // Step 4: Routing easy traffic to the cheapest active "Basic" model
  // (only counts incremental savings over the target model's post-cache/batch cost).
  const routingAssumption = getRoutingAssumption(workload.task);
  const cheapestSmall = findCheapestEligibleModel(workload, "Basic");

  let routingModel: string | null = null;
  let routingShare = 0;
  let routingSavings = 0;
  let afterRoutingCost = afterBatchCost;

  if (
    cheapestSmall &&
    cheapestSmall.model !== targetModel &&
    routingAssumption.easyShare > 0
  ) {
    const smallResult = calculateCost(
      buildTargetWorkload(workload, cheapestSmall.model, undefined, undefined)
    );

    if (smallResult.optimizedCost < afterBatchCost) {
      routingModel = cheapestSmall.model;
      routingShare = routingAssumption.easyShare;
      afterRoutingCost =
        afterBatchCost * (1 - routingShare) +
        smallResult.optimizedCost * routingShare;
      routingSavings = Math.max(0, afterBatchCost - afterRoutingCost);
    }
  }

  const selfServeOptimizedCost = Math.max(0, afterRoutingCost);
  const totalSelfServeSavings = Math.max(0, baselineCost - selfServeOptimizedCost);

  // Step 5: Meterline committed capacity add-on (flat 20% off remaining list spend)
  const meterlineDiscountSavings =
    selfServeOptimizedCost * METERLINE_COMMITTED_DISCOUNT;
  const withMeterlineCost = selfServeOptimizedCost - meterlineDiscountSavings;

  // Deterministic one-sentence reason
  let reason: string;
  if (shouldDowngrade) {
    reason = `Switch from ${workload.model} to ${targetModel} (${formatQualityLabel(
      workload.quality
    )} tier), then apply supported caching/batch levers to avoid double-counting.`;
  } else if (cachingSavings > 0 || batchSavings > 0) {
    reason = `Stay on ${workload.model} for quality requirements and capture savings via caching/batch discounts on the current SKU.`;
  } else if (routingSavings > 0 && routingModel) {
    reason = `Keep hard traffic on ${workload.model} and route ${Math.round(
      routingShare * 100
    )}% of easy requests to ${routingModel}.`;
  } else {
    reason = `${workload.model} is already the lowest-cost eligible option for this task and traffic pattern.`;
  }

  return {
    baselineCost,
    targetModel,
    targetProvider,
    routingModel,
    routingShare,
    routingRationale: routingAssumption.rationale,
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    totalSelfServeSavings,
    selfServeOptimizedCost,
    meterlineDiscountSavings,
    withMeterlineCost,
    reason,
  };
}

export function aggregateTotals(breakdowns: LeverBreakdown[]): AggregateTotals {
  const currentCost = breakdowns.reduce((sum, b) => sum + b.baselineCost, 0);
  const optimizedCost = breakdowns.reduce(
    (sum, b) => sum + b.selfServeOptimizedCost,
    0
  );
  const downgradeSavings = breakdowns.reduce((sum, b) => sum + b.downgradeSavings, 0);
  const cachingSavings = breakdowns.reduce((sum, b) => sum + b.cachingSavings, 0);
  const batchSavings = breakdowns.reduce((sum, b) => sum + b.batchSavings, 0);
  const routingSavings = breakdowns.reduce((sum, b) => sum + b.routingSavings, 0);
  const meterlineDiscountSavings = breakdowns.reduce(
    (sum, b) => sum + b.meterlineDiscountSavings,
    0
  );
  const withMeterlineCost = breakdowns.reduce(
    (sum, b) => sum + b.withMeterlineCost,
    0
  );

  const savings = Math.max(0, currentCost - optimizedCost);

  return {
    currentCost,
    optimizedCost,
    savings,
    annualSavings: savings * 12,
    savingsPercentage: currentCost > 0 ? (savings / currentCost) * 100 : 0,
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    meterlineDiscountSavings,
    withMeterlineCost,
  };
}
