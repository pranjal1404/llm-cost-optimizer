import type { Workload } from "./costEngine";

const UUID_REGEX = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const SHARE_TOKEN_REGEX = /^[a-f0-9]{64}$/;

/** Escape untrusted text before interpolating into HTML email bodies. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

export function isValidBrowserId(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

export function isValidShareToken(value: unknown): value is string {
  return typeof value === "string" && SHARE_TOKEN_REGEX.test(value);
}

/**
 * Only allow share URLs pointing to the exact same origin and matching `/shared/<64-hex>`.
 * Blocks external phishing links, javascript:/data: URIs, and path traversal.
 */
export function sanitizeShareUrl(
  candidate: unknown,
  expectedOrigin: string
): string {
  if (typeof candidate !== "string" || !candidate.trim()) {
    return "";
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    if (parsed.origin !== expectedOrigin) {
      return "";
    }
    const match = parsed.pathname.match(/^\/shared\/([a-f0-9]{64})$/);
    if (!match) {
      return "";
    }
    return `${expectedOrigin}/shared/${match[1]}`;
  } catch {
    return "";
  }
}

/**
 * Strict allow-list sanitizer for workload objects sent to POST /api/reports.
 * Drops any unexpected keys (e.g., email, company, prototype keys, arbitrary bloat)
 * so PII or oversized payloads cannot be smuggled into public reports.
 */
export function sanitizeWorkloadInput(raw: unknown, fallbackId = 1): Workload {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Workload entry must be an object.");
  }

  const obj = raw as Record<string, unknown>;
  const asCleanString = (val: unknown, maxLen: number, fallback = "") => {
    if (typeof val === "number" && Number.isFinite(val)) {
      return String(val).slice(0, maxLen);
    }
    if (typeof val === "string") {
      return val.trim().slice(0, maxLen);
    }
    return fallback;
  };

  const rawId = Number(obj.id);
  const id = Number.isInteger(rawId) && rawId > 0 ? rawId : fallbackId;
  const cacheDuration = obj.cacheDuration === "1h" ? "1h" : "5m";

  return {
    id,
    name: asCleanString(obj.name, 80, "") || undefined,
    provider: asCleanString(obj.provider, 40),
    model: asCleanString(obj.model, 80),
    requests: asCleanString(obj.requests, 20),
    inputTokens: asCleanString(obj.inputTokens, 20),
    outputTokens: asCleanString(obj.outputTokens, 20),
    task: asCleanString(obj.task, 60),
    quality: asCleanString(obj.quality, 40),
    cache: asCleanString(obj.cache, 10, "0"),
    batch: asCleanString(obj.batch, 10, "0"),
    cacheWritePercent: asCleanString(obj.cacheWritePercent, 10, "0"),
    cacheDuration,
    cacheStorageHours: asCleanString(obj.cacheStorageHours, 20, "0"),
    cacheStorageTokens: asCleanString(obj.cacheStorageTokens, 20, "0"),
    peakPercent: asCleanString(obj.peakPercent, 10, "0"),
  };
}

/** Reject MongoDB operator injection or malformed strings in user-supplied identifiers. */
export function hasNoMongoOperator(value: unknown): boolean {
  if (typeof value === "string") return true;
  if (typeof value === "number" || typeof value === "boolean" || value === null) return true;
  return false;
}
