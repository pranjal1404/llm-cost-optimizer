
import { z } from "zod";

export const workloadItemSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),

  requests: z.number().positive(),
  inputTokens: z.number().nonnegative(),
  outputTokens: z.number().nonnegative(),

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
});

export const workloadSchema = z.object({
  workloads: z.array(workloadItemSchema).min(1).max(20),
});

export type WorkloadInput = z.infer<typeof workloadItemSchema>;
export type WorkloadData = z.infer<typeof workloadSchema>;
