import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { validateIntakeOutput } from "@/lib/intakeValidator";
import { INTAKE_SYSTEM_INSTRUCTION } from "@/lib/intakePrompt";
import {
  checkRateLimit,
  getClientIp,
  reserveDailyLlmBudget,
} from "@/lib/rateLimit";

const INTAKE_TIMEOUT_MS = 15_000;
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

const requestSchema = z.object({
  description: z.string().trim().min(10).max(4000),
});

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("AI_TIMEOUT")),
      ms
    );
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  try {
    // 1. Per-IP rate limit
    const ip = getClientIp(request);
    const rateCheck = checkRateLimit(
      "intake",
      ip,
      RATE_LIMIT_MAX,
      RATE_LIMIT_WINDOW_MS
    );

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error:
            "Too many AI intake requests from this IP. Please use the manual form below or try again shortly.",
          fallbackToManual: true,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    // 2. Check Gemini API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Plain-English AI intake is currently unavailable (API key not configured). You can still fill out the manual form below.",
          fallbackToManual: true,
        },
        { status: 503 }
      );
    }

    // 3. Validate request payload and max input length
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body.", fallbackToManual: true },
        { status: 400 }
      );
    }

    const requestResult = requestSchema.safeParse(body);
    if (!requestResult.success) {
      return NextResponse.json(
        {
          error: "Description must be between 10 and 4,000 characters.",
          fallbackToManual: false,
          details: requestResult.error.flatten(),
        },
        { status: 400 }
      );
    }

    // 4. Enforce hard daily spend cap ($5/day)
    const budget = reserveDailyLlmBudget();
    if (!budget.allowed) {
      return NextResponse.json(
        {
          error:
            "Daily AI intake limit reached for today to protect API spend ($5/day cap). Please use the manual form below — all cost calculations still work.",
          fallbackToManual: true,
        },
        { status: 429 }
      );
    }

    // 5. Call Gemini with a hard timeout
    const ai = new GoogleGenAI({ apiKey });
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const response = await withTimeout(
      ai.models.generateContent({
        model: modelName,
        contents: requestResult.data.description,
        config: {
          systemInstruction: INTAKE_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          temperature: 0.1,
          maxOutputTokens: 2048,
        },
      }),
      INTAKE_TIMEOUT_MS
    );

    // 6. Validate LLM output against Zod schema + catalog constraints
    const validation = validateIntakeOutput(response.text ?? "");
    if (!validation.ok) {
      return NextResponse.json(
        {
          error: validation.error,
          fallbackToManual: true,
          details: validation.details,
        },
        { status: validation.status }
      );
    }

    return NextResponse.json({
      success: true,
      data: validation.data,
    });
  } catch (error) {
    const isTimeout =
      error instanceof Error && error.message === "AI_TIMEOUT";

    console.error("Gemini intake error:", error);

    return NextResponse.json(
      {
        error: isTimeout
          ? "AI intake timed out after 15 seconds. Please use the manual form below."
          : "AI intake is temporarily unavailable. Please use the manual form below.",
        fallbackToManual: true,
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
