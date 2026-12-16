
import { describe, it, expect } from "vitest";
import { calculateCost, type Workload } from "./costEngine";

const workload: Workload = {
  id: 1,
  provider: "Anthropic",
  model: "claude-sonnet-4-6",
  requests: "200000",
  inputTokens: "4000",
  outputTokens: "1500",
  task: "Coding",
  quality: "High",
  cache: "30",
  batch: "50",
};

describe("calculateCost", () => {
  it("calculates current and optimized costs correctly", () => {
    const result = calculateCost(workload);

    expect(result.currentCost).toBeCloseTo(6900, 2);
    expect(result.optimizedCost).toBeCloseTo(4851, 2);
    expect(result.savings).toBeCloseTo(2049, 2);
  });

  it("returns zero savings when caching and batching are disabled", () => {
    const result = calculateCost({
      ...workload,
      cache: "0",
      batch: "0",
    });

    expect(result.currentCost).toBeCloseTo(6900, 2);
    expect(result.optimizedCost).toBeCloseTo(6900, 2);
    expect(result.savings).toBeCloseTo(0, 2);
  });

  it("rejects negative request values", () => {
    expect(() =>
      calculateCost({
        ...workload,
        requests: "-100",
      }),
    ).toThrow();
  });

  it("rejects percentages above 100", () => {
    expect(() =>
      calculateCost({
        ...workload,
        cache: "120",
      }),
    ).toThrow();
  });

  it("rejects unknown models", () => {
    expect(() =>
      calculateCost({
        ...workload,
        model: "unknown-model",
      }),
    ).toThrow();
  });

  it("rejects blank request values", () => {
    expect(() =>
      calculateCost({
        ...workload,
        requests: "",
      }),
    ).toThrow("requests cannot be empty.");
  });

  it("rejects fractional request counts", () => {
    expect(() =>
      calculateCost({
        ...workload,
        requests: "10.5",
      }),
    ).toThrow("Requests and token counts must be whole numbers.");
  });

  it("rejects fractional token counts", () => {
    expect(() =>
      calculateCost({
        ...workload,
        inputTokens: "100.5",
      }),
    ).toThrow("Requests and token counts must be whole numbers.");
  });

  it("rejects provider and model mismatches", () => {
    expect(() =>
      calculateCost({
        ...workload,
        provider: "Google Gemini",
      }),
    ).toThrow("Provider mismatch");
  });

  it("does not apply caching discounts to Mistral Small 4", () => {
    const result = calculateCost({
      ...workload,
      provider: "Mistral",
      model: "mistral-small-4",
      requests: "1000000",
      inputTokens: "1000",
      outputTokens: "0",
      cache: "100",
      batch: "0",
    });

    expect(result.currentCost).toBeCloseTo(150, 2);
    expect(result.optimizedCost).toBeCloseTo(150, 2);
    expect(result.savings).toBeCloseTo(0, 2);
  });

  it("does not apply caching discounts to Together Qwen", () => {
    const result = calculateCost({
      ...workload,
      provider: "Together AI",
      model: "Qwen/Qwen3.8-Flash",
      requests: "1000000",
      inputTokens: "1000",
      outputTokens: "0",
      cache: "100",
      batch: "0",
    });

    expect(result.currentCost).toBeCloseTo(150, 2);
    expect(result.optimizedCost).toBeCloseTo(150, 2);
    expect(result.savings).toBeCloseTo(0, 2);
  });

  it("does not apply batch discounts to DeepSeek", () => {
    const result = calculateCost({
      ...workload,
      provider: "DeepSeek",
      model: "deepseek-flash",
      requests: "1000000",
      inputTokens: "1000",
      outputTokens: "0",
      cache: "0",
      batch: "100",
    });

    expect(result.currentCost).toBeCloseTo(150, 2);
    expect(result.optimizedCost).toBeCloseTo(150, 2);
    expect(result.savings).toBeCloseTo(0, 2);
  });

  it("still applies caching and batch discounts to Gemini", () => {
    const result = calculateCost({
      ...workload,
      provider: "Google Gemini",
      model: "gemini-3.5-flash-lite",
      requests: "100000",
      inputTokens: "2000",
      outputTokens: "500",
      cache: "30",
      batch: "50",
    });

    expect(result.currentCost).toBeCloseTo(185, 2);
    expect(result.optimizedCost).toBeCloseTo(130.65, 2);
    expect(result.savings).toBeCloseTo(54.35, 2);
  });
});
