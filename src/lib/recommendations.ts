import { pricing } from "./pricing";
import { calculateCost, Workload } from "./costEngine";
import {
  formatQualityLabel,
  getModelSuitability,
} from "./modelSuitability";

export type ModelRecommendation = {
  model: string;
  provider: string;
  tier: string;
  estimatedMonthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  source: string;
  reason: string;
  tradeOff: string;
  qualityNote: string;
};

export function getRecommendations(
  workload: Workload,
  limit = 3
): ModelRecommendation[] {
  const currentResult = calculateCost(workload);
  const currentCost = currentResult.optimizedCost;

  if (currentCost <= 0) {
    return [];
  }

  const recommendations = Object.entries(pricing)
    .filter(([model, details]) => {
      return model !== workload.model && details.modelStatus !== "deprecated";
    })
    .map(([model, details]) => {
      const suitability = getModelSuitability(
        model,
        workload.task,
        workload.quality
      );

      if (!suitability.suitable) {
        return null;
      }

      // Do not carry provider-specific pricing settings
      // from the original model to an alternative.
      const alternativeWorkload: Workload = {
        ...workload,
        model,
        provider: details.provider,
        cacheWritePercent: "0",
        cacheDuration: "5m",
        cacheStorageHours: "0",
        cacheStorageTokens: "0",
        peakPercent: "0",
        cache: details.supportsCaching ? workload.cache : "0",
        batch: details.supportsBatch ? workload.batch : "0",
      };

      const result = calculateCost(alternativeWorkload);
      const monthlySavings = currentCost - result.optimizedCost;

      if (monthlySavings <= 0) {
        return null;
      }

      return {
        model,
        provider: details.provider,
        tier: formatQualityLabel(suitability.tier),
        estimatedMonthlyCost: result.optimizedCost,
        monthlySavings,
        savingsPercentage: (monthlySavings / currentCost) * 100,
        source: details.source,
        reason: suitability.reason,
        tradeOff: suitability.tradeOff,
        qualityNote:
          "Tier placement is backed by official docs listed in MODEL_TIERS.md. Validate output quality on a sample of your real prompts before switching.",
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.estimatedMonthlyCost - b.estimatedMonthlyCost);

  return recommendations.slice(0, Math.max(0, limit));
}
