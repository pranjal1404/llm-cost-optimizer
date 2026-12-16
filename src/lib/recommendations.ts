
import { pricing } from "./pricing";
import { calculateCost, Workload } from "./costEngine";
import { getModelSuitability } from "./modelSuitability";

export type ModelRecommendation = {
  model: string;
  provider: string;
  estimatedMonthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
  source: string;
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
      return (
        model !== workload.model &&
        details.modelStatus !== "deprecated"
      );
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

        // Keep only optimizations supported by the alternative.
        cache: details.supportsCaching
          ? workload.cache
          : "0",

        batch: details.supportsBatch
          ? workload.batch
          : "0",
      };

      const result = calculateCost(alternativeWorkload);

      const monthlySavings =
        currentCost - result.optimizedCost;

      if (monthlySavings <= 0) {
        return null;
      }

      return {
        model,
        provider: details.provider,
        estimatedMonthlyCost: result.optimizedCost,
        monthlySavings,
        savingsPercentage:
          (monthlySavings / currentCost) * 100,
        source: details.source,
        qualityNote:
          "Preliminary task and quality compatibility estimate, not a verified benchmark. Validate output quality with real outputs before switching.",
      };
    })
    .filter(
      (item): item is NonNullable<typeof item> =>
        item !== null
    )
    .sort(
      (a, b) =>
        a.estimatedMonthlyCost - b.estimatedMonthlyCost
    );

  return recommendations.slice(0, Math.max(0, limit));
}
