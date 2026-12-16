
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
    expect(result.optimizedCost).toBeCloseTo(4689, 2);
    expect(result.savings).toBeCloseTo(2211, 2);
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
      calculateCost({ ...workload, requests: "-100" })
    ).toThrow("requests must be a valid non-negative number.");
  });

  it("rejects percentages above 100", () => {
    expect(() =>
      calculateCost({ ...workload, cache: "120" })
    ).toThrow("Percentages cannot exceed 100.");
  });

  it("rejects unknown models", () => {
    expect(() =>
      calculateCost({ ...workload, model: "unknown-model" })
    ).toThrow("Pricing unavailable for model: unknown-model");
  });

  it("rejects blank request values", () => {
    expect(() =>
      calculateCost({ ...workload, requests: "" })
    ).toThrow("requests cannot be empty.");
  });

  it("rejects fractional request counts", () => {
    expect(() =>
      calculateCost({ ...workload, requests: "10.5" })
    ).toThrow("Requests and token counts must be whole numbers.");
  });

  it("rejects fractional token counts", () => {
    expect(() =>
      calculateCost({ ...workload, inputTokens: "100.5" })
    ).toThrow("Requests and token counts must be whole numbers.");
  });

  it("rejects provider and model mismatches", () => {
    expect(() =>
      calculateCost({
        ...workload,
        provider: "Google Gemini",
      })
    ).toThrow(
      "Provider mismatch: claude-sonnet-4-6 belongs to Anthropic."
    );
  });

  it("does not apply caching discounts to Mistral Small 4", () => {
    const result = calculateCost({
      ...workload,
      provider: "Mistral",
      model: "mistral-small-4",
      requests: "1000000",
      inputTokens: "100",
      outputTokens: "0",
      cache: "100",
      batch: "0",
    });

    expect(result.currentCost).toBeCloseTo(15, 2);
    expect(result.optimizedCost).toBeCloseTo(15, 2);
  });

  it("does not apply caching discounts to Together Qwen", () => {
    const result = calculateCost({
      ...workload,
      provider: "Together AI",
      model: "Qwen/Qwen3.8-Flash",
      requests: "1000000",
      inputTokens: "100",
      outputTokens: "0",
      cache: "100",
      batch: "0",
    });

    expect(result.currentCost).toBeCloseTo(15, 2);
    expect(result.optimizedCost).toBeCloseTo(15, 2);
  });

  it("does not apply batch discounts to DeepSeek", () => {
    const result = calculateCost({
      ...workload,
      provider: "DeepSeek",
      model: "deepseek-flash",
      requests: "1000000",
      inputTokens: "100",
      outputTokens: "0",
      cache: "0",
      batch: "100",
    });

    expect(result.currentCost).toBeCloseTo(15, 2);
    expect(result.optimizedCost).toBeCloseTo(15, 2);
  });

  it("applies caching and batch discounts to Gemini", () => {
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
    expect(result.optimizedCost).toBeCloseTo(126.6, 2);
    expect(result.savings).toBeCloseTo(58.4, 2);
  });

  it("calculates Anthropic cache-write costs", () => {
    const result = calculateCost({
      ...workload,
      cache: "0",
      cacheWritePercent: "20",
      cacheDuration: "5m",
      batch: "50",
    });

    expect(result.cacheWriteCost).toBeCloseTo(450, 2);
    expect(result.optimizedCost).toBeCloseTo(5265, 2);
  });

  it("uses the one-hour cache-write rate when selected", () => {
    const fiveMinute = calculateCost({
      ...workload,
      cache: "0",
      cacheWritePercent: "20",
      cacheDuration: "5m",
      batch: "50",
    });

    const oneHour = calculateCost({
      ...workload,
      cache: "0",
      cacheWritePercent: "20",
      cacheDuration: "1h",
      batch: "50",
    });

    expect(oneHour.cacheWriteCost).toBeGreaterThan(
      fiveMinute.cacheWriteCost
    );

    expect(oneHour.cacheWriteCost).toBeCloseTo(720, 2);
  });

  it("calculates Gemini cache storage costs", () => {
    const result = calculateCost({
      ...workload,
      provider: "Google Gemini",
      model: "gemini-3.5-flash-lite",
      requests: "100000",
      inputTokens: "2000",
      outputTokens: "500",
      cache: "0",
      batch: "0",
      cacheStorageTokens: "2000000",
      cacheStorageHours: "10",
    });

    expect(result.cacheStorageCost).toBeCloseTo(20, 2);
    expect(result.optimizedCost).toBeCloseTo(205, 2);
  });

  it("calculates DeepSeek peak-hour pricing", () => {
    const result = calculateCost({
      ...workload,
      provider: "DeepSeek",
      model: "deepseek-flash",
      requests: "1000000",
      inputTokens: "1",
      outputTokens: "1",
      cache: "0",
      batch: "0",
      peakPercent: "50",
    });

    expect(result.currentCost).toBeCloseTo(1.125, 4);
    expect(result.optimizedCost).toBeCloseTo(1.125, 4);
  });

  it("applies DeepSeek cached-input pricing across peak and off-peak usage", () => {
    const result = calculateCost({
      ...workload,
      provider: "DeepSeek",
      model: "deepseek-flash",
      requests: "1000000",
      inputTokens: "1",
      outputTokens: "1",
      cache: "50",
      batch: "0",
      peakPercent: "50",
    });

    expect(result.optimizedCost).toBeCloseTo(1.01475, 5);
    expect(result.savings).toBeCloseTo(0.11025, 5);
  });

  it("rejects cache percentages that exceed the available input", () => {
    expect(() =>
      calculateCost({
        ...workload,
        cache: "60",
        cacheWritePercent: "50",
      })
    ).toThrow(
      "Cache hit and cache write percentages cannot add up to more than 100%."
    );
  });

  it("rejects cache writes for models without separate cache-write pricing", () => {
    expect(() =>
      calculateCost({
        ...workload,
        provider: "DeepSeek",
        model: "deepseek-flash",
        cacheWritePercent: "20",
      })
    ).toThrow(
      "This model does not support separately priced cache writes."
    );
  });

  it("rejects peak pricing for models without peak rates", () => {
    expect(() =>
      calculateCost({
        ...workload,
        peakPercent: "50",
      })
    ).toThrow(
      "Peak-hour pricing is not available for this model."
    );
  });

  it("rejects incomplete cache storage information", () => {
    expect(() =>
      calculateCost({
        ...workload,
        provider: "Google Gemini",
        model: "gemini-3.5-flash-lite",
        cacheStorageTokens: "1000000",
        cacheStorageHours: "0",
      })
    ).toThrow(
      "Enter both cache storage tokens and storage hours."
    );
  });
});
