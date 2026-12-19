import { describe, expect, it } from "vitest";
import {
  aggregateTotals,
  calculateCost,
  calculateLeverBreakdown,
  METERLINE_COMMITTED_DISCOUNT,
  type Workload,
} from "./costEngine";

const frontierChatWorkload: Workload = {
  id: 1,
  provider: "Anthropic",
  model: "claude-opus-4-7",
  requests: "100000",
  inputTokens: "2000",
  outputTokens: "500",
  task: "Chat / Conversation",
  quality: "Standard",
  cache: "50",
  batch: "20",
};

describe("calculateLeverBreakdown (non-double-counting)", () => {
  it("sums sequential levers strictly to total self-serve savings", () => {
    const b = calculateLeverBreakdown(frontierChatWorkload);

    const sumOfLevers =
      b.downgradeSavings +
      b.cachingSavings +
      b.batchSavings +
      b.routingSavings;

    expect(sumOfLevers).toBeCloseTo(b.totalSelfServeSavings, 6);
    expect(b.baselineCost - b.selfServeOptimizedCost).toBeCloseTo(
      b.totalSelfServeSavings,
      6
    );
  });

  it("never double-counts caching savings on a model that was replaced", () => {
    const b = calculateLeverBreakdown(frontierChatWorkload);

    // Caching savings on the OLD model (claude-opus-4-7) would be far larger than the
    // entire cost of the target model after downgrade.
    const oldModelList = calculateCost({
      ...frontierChatWorkload,
      cache: "0",
      batch: "0",
    }).currentCost;
    const oldModelCached = calculateCost({
      ...frontierChatWorkload,
      batch: "0",
    }).optimizedCost;
    const oldModelCachingSavings = oldModelList - oldModelCached;

    expect(b.targetModel).not.toBe(frontierChatWorkload.model);
    expect(b.cachingSavings).toBeLessThan(oldModelCachingSavings);
    expect(b.selfServeOptimizedCost).toBeGreaterThanOrEqual(0);
  });

  it("does not stack routing savings when already on the cheapest eligible model", () => {
    const cheapestWorkload: Workload = {
      id: 2,
      provider: "OpenAI",
      model: "gpt-5-nano",
      requests: "500000",
      inputTokens: "500",
      outputTokens: "100",
      task: "Classification / Extraction",
      quality: "Basic",
      cache: "0",
      batch: "100",
    };

    const b = calculateLeverBreakdown(cheapestWorkload);
    expect(b.targetModel).toBe("gpt-5-nano");
    expect(b.downgradeSavings).toBeCloseTo(0, 6);
    expect(b.routingSavings).toBeCloseTo(0, 6);
    expect(b.routingModel).toBeNull();
  });

  it("applies Meterline flat 20% committed capacity discount only to remaining spend", () => {
    const b = calculateLeverBreakdown(frontierChatWorkload);

    expect(b.meterlineDiscountSavings).toBeCloseTo(
      b.selfServeOptimizedCost * METERLINE_COMMITTED_DISCOUNT,
      6
    );
    expect(b.withMeterlineCost).toBeCloseTo(
      b.selfServeOptimizedCost * (1 - METERLINE_COMMITTED_DISCOUNT),
      6
    );
  });

  it("aggregates multiple workload breakdowns accurately", () => {
    const line1 = calculateLeverBreakdown(frontierChatWorkload);
    const line2 = calculateLeverBreakdown({
      id: 3,
      provider: "OpenAI",
      model: "gpt-5.2",
      requests: "40000",
      inputTokens: "1500",
      outputTokens: "400",
      task: "Code Generation",
      quality: "High",
      cache: "40",
      batch: "0",
    });

    const totals = aggregateTotals([line1, line2]);
    expect(totals.currentCost).toBeCloseTo(
      line1.baselineCost + line2.baselineCost,
      6
    );
    expect(totals.savings).toBeCloseTo(
      totals.downgradeSavings +
        totals.cachingSavings +
        totals.batchSavings +
        totals.routingSavings,
      6
    );
    expect(totals.annualSavings).toBeCloseTo(totals.savings * 12, 6);
  });
});
