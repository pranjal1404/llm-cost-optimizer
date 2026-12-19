import { createHash } from "crypto";
import clientPromise from "./mongodb";
import { isValidShareToken } from "./security";

export type PublicSharedReport = {
  _id: string;
  createdAt: string;
  totals: {
    currentCost: number;
    optimizedCost: number;
    savings: number;
    annualSavings: number;
    savingsPercentage: number;
    downgradeSavings?: number;
    cachingSavings?: number;
    batchSavings?: number;
    routingSavings?: number;
    meterlineDiscountSavings?: number;
    withMeterlineCost?: number;
  };
  workloads: Array<{
    workload: {
      provider: string;
      model: string;
      requests: string;
      inputTokens: string;
      outputTokens: string;
      task: string;
      quality: string;
    };
    result: {
      currentCost: number;
      optimizedCost: number;
      savings: number;
    };
    levers?: {
      baselineCost: number;
      targetModel: string;
      targetProvider: string;
      routingModel: string | null;
      routingShare: number;
      routingRationale: string;
      downgradeSavings: number;
      cachingSavings: number;
      batchSavings: number;
      routingSavings: number;
      totalSelfServeSavings: number;
      selfServeOptimizedCost: number;
      meterlineDiscountSavings: number;
      withMeterlineCost: number;
      reason: string;
    };
    recommendations: Array<{
      provider: string;
      model: string;
      tier?: string;
      estimatedMonthlyCost: number;
      monthlySavings: number;
      savingsPercentage: number;
      source: string;
      reason?: string;
      tradeOff?: string;
      qualityNote: string;
    }>;
  }>;
};

export async function getPublicSharedReport(
  token: string
): Promise<PublicSharedReport | null> {
  if (!isValidShareToken(token)) {
    return null;
  }

  try {
    const shareTokenHash = createHash("sha256").update(token).digest("hex");
    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    // Explicit projection ensures email, company name, and browserId can never leak publicly.
    const report = await database.collection("reports").findOne(
      { shareTokenHash },
      {
        projection: {
          workloads: 1,
          totals: 1,
          createdAt: 1,
        },
      }
    );

    if (!report) {
      return null;
    }

    return {
      _id: report._id.toString(),
      createdAt:
        report.createdAt instanceof Date
          ? report.createdAt.toISOString()
          : String(report.createdAt),
      totals: report.totals,
      workloads: report.workloads,
    };
  } catch (error) {
    console.error("Failed to fetch shared report:", error);
    return null;
  }
}
