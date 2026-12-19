import { pricing } from "./pricing";
import { workloadSchema, type WorkloadData } from "./workloadSchema";

export type IntakeValidationResult =
  | { ok: true; data: WorkloadData }
  | { ok: false; error: string; status: 422 | 502; details?: unknown };

/**
 * Parses and validates raw text returned by the intake LLM.
 * Kept pure so it can be unit-tested independently of the Gemini SDK or HTTP layer.
 */
export function validateIntakeOutput(rawContent: string): IntakeValidationResult {
  if (!rawContent || !rawContent.trim()) {
    return {
      ok: false,
      status: 502,
      error: "The AI extractor returned an empty response. Please use the manual form below.",
    };
  }

  // Strip optional markdown code fences if a model ignores responseMimeType
  const cleaned = rawContent
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    return {
      ok: false,
      status: 502,
      error: "The AI extractor returned invalid JSON. Please use the manual form below.",
    };
  }

  const schemaResult = workloadSchema.safeParse(parsedJson);
  if (!schemaResult.success) {
    return {
      ok: false,
      status: 422,
      error: "Extracted workload data failed schema validation. Please fill in the manual form.",
      details: schemaResult.error.flatten(),
    };
  }

  for (const workload of schemaResult.data.workloads) {
    const modelDetails = pricing[workload.model];

    if (!modelDetails || modelDetails.provider !== workload.provider) {
      return {
        ok: false,
        status: 422,
        error: `Unsupported provider/model pair returned: ${workload.provider} / ${workload.model}.`,
      };
    }

    if (workload.cache + workload.cacheWritePercent > 100) {
      return {
        ok: false,
        status: 422,
        error: "Extracted cache hit and cache write percentages exceed 100%.",
      };
    }

    if (
      workload.cacheWritePercent > 0 &&
      (modelDetails.cacheWrite5m === undefined ||
        modelDetails.cacheWrite1h === undefined)
    ) {
      return {
        ok: false,
        status: 422,
        error: `${workload.model} does not support separately priced cache writes.`,
      };
    }

    if (
      (workload.cacheStorageHours > 0 || workload.cacheStorageTokens > 0) &&
      modelDetails.cacheStoragePerMillionTokensPerHour === undefined
    ) {
      return {
        ok: false,
        status: 422,
        error: `${workload.model} does not support billed cache storage.`,
      };
    }

    if (workload.peakPercent > 0 && modelDetails.peak === undefined) {
      return {
        ok: false,
        status: 422,
        error: `${workload.model} does not support peak-hour pricing.`,
      };
    }
  }

  return { ok: true, data: schemaResult.data };
}
