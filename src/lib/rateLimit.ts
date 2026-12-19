/**
 * In-memory rate limiting and daily LLM spend cap.
 *
 * Note on serverless scale: in-memory state resets across cold starts / instances.
 * For production scale (10k reports/day), swap this store for Upstash Redis or
 * MongoDB TTL collections (documented in ARCHITECTURE.md).
 * Even per-instance, we pair this with a hard daily dollar cap ($5.00/day max)
 * and a conservative per-call cost reservation so no visitor can run up LLM spend.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export const DAILY_LLM_SPEND_CAP_USD = 5.0;
// Worst-case estimate per Gemini Flash-Lite intake call (4k chars input ~1.2k tokens + ~2k output tokens)
export const ESTIMATED_INTAKE_CALL_COST_USD = 0.01;

type Bucket = {
  count: number;
  resetAt: number;
};

const ipBuckets = new Map<string, Bucket>();
let dailySpend = {
  dateKey: currentDateKey(),
  reservedUsd: 0,
  calls: 0,
};

function currentDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function resetDailySpendIfNeeded() {
  const key = currentDateKey();
  if (dailySpend.dateKey !== key) {
    dailySpend = { dateKey: key, reservedUsd: 0, calls: 0 };
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function checkRateLimit(
  namespace: string,
  ip: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const key = `${namespace}:${ip}`;
  const existing = ipBuckets.get(key);

  if (!existing || now >= existing.resetAt) {
    ipBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function reserveDailyLlmBudget(
  estimatedUsd = ESTIMATED_INTAKE_CALL_COST_USD
): { allowed: boolean; spentUsd: number; capUsd: number } {
  resetDailySpendIfNeeded();

  if (dailySpend.reservedUsd + estimatedUsd > DAILY_LLM_SPEND_CAP_USD) {
    return {
      allowed: false,
      spentUsd: Number(dailySpend.reservedUsd.toFixed(4)),
      capUsd: DAILY_LLM_SPEND_CAP_USD,
    };
  }

  dailySpend.reservedUsd += estimatedUsd;
  dailySpend.calls += 1;
  return {
    allowed: true,
    spentUsd: Number(dailySpend.reservedUsd.toFixed(4)),
    capUsd: DAILY_LLM_SPEND_CAP_USD,
  };
}

export function getDailyLlmBudgetSnapshot() {
  resetDailySpendIfNeeded();
  return {
    dateKey: dailySpend.dateKey,
    spentUsd: Number(dailySpend.reservedUsd.toFixed(4)),
    capUsd: DAILY_LLM_SPEND_CAP_USD,
    calls: dailySpend.calls,
    resetsInMs: DAY_MS - (Date.now() % DAY_MS),
  };
}

/** Test-only helper to reset state between unit tests. */
export function __resetRateLimitStateForTests() {
  ipBuckets.clear();
  dailySpend = { dateKey: currentDateKey(), reservedUsd: 0, calls: 0 };
}
