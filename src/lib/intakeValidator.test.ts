import { describe, expect, it } from "vitest";
import { validateIntakeOutput } from "./intakeValidator";

describe("validateIntakeOutput (LLM intake safety)", () => {
  it("accepts a valid structured JSON payload with inferredFields", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          provider: "OpenAI",
          model: "gpt-5.2",
          requests: 40000,
          inputTokens: 2000,
          outputTokens: 450,
          task: "Chat / Conversation",
          quality: "medium",
          cache: 60,
          batch: 0,
          cacheWritePercent: 0,
          cacheDuration: "5m",
          cacheStorageHours: 0,
          cacheStorageTokens: 0,
          peakPercent: 0,
          inferredFields: ["model", "inputTokens", "cache"],
        },
      ],
    });

    const res = validateIntakeOutput(raw);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.workloads[0].inferredFields).toContain("model");
    }
  });

  it("strips accidental markdown code fences before parsing", () => {
    const raw = `\`\`\`json
    {"workloads":[{"provider":"Mistral","model":"mistral-small-4","requests":10000,"inputTokens":500,"outputTokens":100,"task":"Classification / Extraction","quality":"low","cache":0,"batch":100}]}
    \`\`\``;

    const res = validateIntakeOutput(raw);
    expect(res.ok).toBe(true);
  });

  it("rejects malformed JSON cleanly", () => {
    const res = validateIntakeOutput("{not valid json");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(502);
    }
  });

  it("rejects hallucinated provider/model pairs", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          provider: "OpenAI",
          model: "gpt-99-ultra",
          requests: 5000,
          inputTokens: 500,
          outputTokens: 100,
          task: "Chat / Conversation",
          quality: "medium",
          cache: 0,
          batch: 0,
        },
      ],
    });

    const res = validateIntakeOutput(raw);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(422);
      expect(res.error).toContain("Unsupported provider/model pair");
    }
  });

  it("rejects unsupported feature flags (peak hours on non-DeepSeek model)", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          provider: "Anthropic",
          model: "claude-sonnet-4-6",
          requests: 5000,
          inputTokens: 1000,
          outputTokens: 300,
          task: "Code Generation",
          quality: "high",
          cache: 0,
          batch: 0,
          peakPercent: 50,
        },
      ],
    });

    const res = validateIntakeOutput(raw);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(422);
      expect(res.error).toContain("peak-hour pricing");
    }
  });

  it("rejects cache + cacheWritePercent > 100%", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          provider: "Anthropic",
          model: "claude-sonnet-4-6",
          requests: 5000,
          inputTokens: 1000,
          outputTokens: 300,
          task: "Code Generation",
          quality: "high",
          cache: 70,
          cacheWritePercent: 40,
          batch: 0,
        },
      ],
    });

    const res = validateIntakeOutput(raw);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(422);
    }
  });

  it("rejects non-integer or non-positive request counts", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          provider: "OpenAI",
          model: "gpt-5.2",
          requests: 0,
          inputTokens: 1000,
          outputTokens: 200,
          task: "Chat / Conversation",
          quality: "high",
          cache: 0,
          batch: 0,
        },
      ],
    });

    const res = validateIntakeOutput(raw);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(422);
    }
  });
});
