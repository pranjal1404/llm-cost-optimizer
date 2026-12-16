
import { describe, expect, it } from "vitest";
import { getRecommendations } from "./recommendations";
import { Workload, calculateCost } from "./costEngine";

const testWorkload: Workload = {
  id: 1,
  provider: "Anthropic",
  model: "claude-sonnet-4-6",
  requests: "100000",
  inputTokens: "2000",
  outputTokens: "500",
  task: "Code Generation",
  quality: "Standard",
  cache: "30",
  batch: "50",
};

describe("getRecommendations", () => {
  it("returns cheaper alternatives", () => {
    const recommendations = getRecommendations(testWorkload);

    expect(recommendations.length).toBeGreaterThan(0);

    for (const recommendation of recommendations) {
      expect(recommendation.monthlySavings).toBeGreaterThan(0);
    }
  });

  it("compares alternatives against current optimized cost", () => {
    const currentCost = calculateCost(testWorkload).optimizedCost;
    const recommendations = getRecommendations(testWorkload);

    for (const recommendation of recommendations) {
      expect(recommendation.monthlySavings).toBeCloseTo(
        currentCost - recommendation.estimatedMonthlyCost,
        6
      );
    }
  });

  it("does not recommend the current model", () => {
    const recommendations = getRecommendations(testWorkload);

    expect(
      recommendations.some(
        (item) => item.model === testWorkload.model
      )
    ).toBe(false);
  });

  it("does not recommend deprecated models", () => {
    const recommendations = getRecommendations(testWorkload);

    expect(
      recommendations.some(
        (item) => item.model === "gpt-4.1-mini"
      )
    ).toBe(false);
  });

  it("respects the recommendation limit", () => {
    expect(getRecommendations(testWorkload, 2).length).toBeLessThanOrEqual(2);
  });

  it("sorts recommendations by estimated monthly cost", () => {
    const recommendations = getRecommendations(testWorkload);

    for (let i = 1; i < recommendations.length; i++) {
      expect(recommendations[i].estimatedMonthlyCost).toBeGreaterThanOrEqual(
        recommendations[i - 1].estimatedMonthlyCost
      );
    }
  });

  it("includes a quality validation warning", () => {
    const recommendations = getRecommendations(testWorkload);

    for (const item of recommendations) {
      expect(item.qualityNote).toContain("Validate output quality");
    }
  });

  it("does not recommend Standard models for High quality workloads", () => {
    const highQualityWorkload: Workload = {
      ...testWorkload,
      quality: "High",
    };

    const recommendations = getRecommendations(highQualityWorkload);

    const standardModels = [
      "claude-haiku-4-5",
      "gemini-3.5-flash-lite",
      "gemini-2.5-flash-lite",
      "mistral-small-4",
      "deepseek-flash",
      "Qwen/Qwen3.8-Flash",
      "MiniMaxAI/MiniMax-M3.1",
    ];

    for (const item of recommendations) {
      expect(standardModels).not.toContain(item.model);
    }
  });

  it("returns no recommendations for an unknown task", () => {
    const unknownTaskWorkload: Workload = {
      ...testWorkload,
      task: "Unknown Task",
    };

    expect(getRecommendations(unknownTaskWorkload)).toEqual([]);
  });
});
