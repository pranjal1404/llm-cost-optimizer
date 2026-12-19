import { z } from "zod";

export const workloadItemSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),

  requests: z.number().int().positive(),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),

  task: z.string().min(1),
  quality: z.enum(["low", "medium", "high"]),

  // Basic pricing assumptions
  cache: z.number().min(0).max(100),
  batch: z.number().min(0).max(100),

  // Advanced provider-specific pricing inputs
  cacheWritePercent: z.number().min(0).max(100).default(0),
  cacheDuration: z.enum(["5m", "1h"]).default("5m"),
  cacheStorageHours: z.number().min(0).default(0),
  cacheStorageTokens: z.number().min(0).default(0),
  peakPercent: z.number().min(0).max(100).default(0),

  // Tracks fields the LLM inferred rather than reading directly from the user's text
  inferredFields: z.array(z.string()).default([]),
});

export const workloadSchema = z.object({
  workloads: z.array(workloadItemSchema).min(1).max(20),
});

export const leadSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, "Email address is too long.")
    .email("Please enter a valid email address."),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  monthlySpendBand: z
    .enum([
      "",
      "Under $500",
      "$500 - $2,000",
      "$2,000 - $10,000",
      "$10,000 - $50,000",
      "$50,000+",
    ])
    .optional()
    .default(""),
  alertOptIn: z.boolean().optional().default(false),
});

export type WorkloadInput = z.infer<typeof workloadItemSchema>;
export type WorkloadData = z.infer<typeof workloadSchema>;
export type LeadInput = z.infer<typeof leadSchema>;
