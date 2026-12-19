import { beforeEach, describe, expect, it } from "vitest";
import {
  __resetRateLimitStateForTests,
  checkRateLimit,
  DAILY_LLM_SPEND_CAP_USD,
  reserveDailyLlmBudget,
} from "./rateLimit";

describe("rateLimit and daily spend cap", () => {
  beforeEach(() => {
    __resetRateLimitStateForTests();
  });

  it("blocks requests exceeding the per-IP window limit", () => {
    expect(checkRateLimit("intake", "1.2.3.4", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("intake", "1.2.3.4", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("intake", "1.2.3.4", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Separate IP is unaffected
    expect(checkRateLimit("intake", "5.6.7.8", 2, 60_000).allowed).toBe(true);
  });

  it("enforces the hard daily LLM spend cap of $5.00", () => {
    expect(DAILY_LLM_SPEND_CAP_USD).toBe(5);
    expect(reserveDailyLlmBudget(4.99).allowed).toBe(true);
    const blocked = reserveDailyLlmBudget(0.02);
    expect(blocked.allowed).toBe(false);
    expect(blocked.spentUsd).toBeLessThanOrEqual(5);
  });
});
