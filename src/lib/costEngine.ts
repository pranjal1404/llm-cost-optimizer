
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
};

export type CostResult = {
  inputCost: number;
  outputCost: number;
  currentCost: number;
  optimizedCost: number;
  savings: number;
};

export function calculateCost(workload: Workload): CostResult {
  const rate = pricing[workload.model];

  if (!rate) {
    throw new Error(`Pricing unavailable for model: ${workload.model}`);
  }

  if (rate.provider !== workload.provider) {
    throw new Error(
      `Provider mismatch: ${workload.model} belongs to ${rate.provider}.`,
    );
  }

  const numericFields = {
    requests: workload.requests,
    inputTokens: workload.inputTokens,
    outputTokens: workload.outputTokens,
    cache: workload.cache,
    batch: workload.batch,
  };

  for (const [field, value] of Object.entries(numericFields)) {
    if (value.trim() === "") {
      throw new Error(`${field} cannot be empty.`);
    }

    if (!Number.isFinite(Number(value)) || Number(value) < 0) {
      throw new Error(`${field} must be a valid non-negative number.`);
    }
  }

  const requests = Number(workload.requests);
  const inputTokens = Number(workload.inputTokens);
  const outputTokens = Number(workload.outputTokens);
  const requestedCachePercent = Number(workload.cache);
  const requestedBatchPercent = Number(workload.batch);

  if (
    !Number.isInteger(requests) ||
    !Number.isInteger(inputTokens) ||
    !Number.isInteger(outputTokens)
  ) {
    throw new Error("Requests and token counts must be whole numbers.");
  }

  if (requestedCachePercent > 100 || requestedBatchPercent > 100) {
    throw new Error("Percentages cannot exceed 100.");
  }

  // Disable discounts when the pricing database explicitly
  // says that the model does not support them.
  const cachePercent =
    rate.supportsCaching === false ? 0 : requestedCachePercent;

  const batchPercent =
    rate.supportsBatch === false ? 0 : requestedBatchPercent;

  const totalInput = requests * inputTokens;
  const totalOutput = requests * outputTokens;

  // Current cost uses standard input and output pricing.
  const inputCost = (totalInput / 1_000_000) * rate.input;
  const outputCost = (totalOutput / 1_000_000) * rate.output;
  const currentCost = inputCost + outputCost;

  // Separate batch and normal tokens.
  const batchInputTokens = totalInput * (batchPercent / 100);
  const normalInputTokens = totalInput - batchInputTokens;

  const batchOutputTokens = totalOutput * (batchPercent / 100);
  const normalOutputTokens = totalOutput - batchOutputTokens;

  // Apply caching only to non-batch input tokens.
  const cachedInputTokens = normalInputTokens * (cachePercent / 100);
  const uncachedInputTokens = normalInputTokens - cachedInputTokens;

  const optimizedInputCost =
    (batchInputTokens / 1_000_000) * rate.batchInput +
    (cachedInputTokens / 1_000_000) * rate.cachedInput +
    (uncachedInputTokens / 1_000_000) * rate.input;

  const optimizedOutputCost =
    (batchOutputTokens / 1_000_000) * rate.batchOutput +
    (normalOutputTokens / 1_000_000) * rate.output;

  const optimizedCost = optimizedInputCost + optimizedOutputCost;
  const savings = currentCost - optimizedCost;

  return {
    inputCost,
    outputCost,
    currentCost,
    optimizedCost,
    savings,
  };
}
