
import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import {
  calculateCost,
  Workload,
  CostResult,
} from "@/lib/costEngine";
import {
  getRecommendations,
  ModelRecommendation,
} from "@/lib/recommendations";

type ReportWorkloadResult = {
  workload: Workload;
  result: CostResult;
  recommendations: ModelRecommendation[];
};

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (
      !Array.isArray(body.workloads) ||
      body.workloads.length === 0
    ) {
      return NextResponse.json(
        { success: false, message: "No valid workloads provided." },
        { status: 400 }
      );
    }

    let results: ReportWorkloadResult[];

    try {
      results = body.workloads.map((item: unknown) => {
        const workload = item as Workload;

        const result = calculateCost(workload);
        const recommendations = getRecommendations(workload, 3);

        return {
          workload,
          result,
          recommendations,
        };
      });
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          message:
            error instanceof Error
              ? error.message
              : "Invalid workload data.",
        },
        { status: 400 }
      );
    }

    const totalCurrentCost = results.reduce(
      (total: number, item: ReportWorkloadResult) =>
        total + item.result.currentCost,
      0
    );

    const totalOptimizedCost = results.reduce(
      (total: number, item: ReportWorkloadResult) =>
        total + item.result.optimizedCost,
      0
    );

    const totalSavings = results.reduce(
      (total: number, item: ReportWorkloadResult) =>
        total + item.result.savings,
      0
    );

    const report = {
      workloads: results,
      totals: {
        currentCost: totalCurrentCost,
        optimizedCost: totalOptimizedCost,
        savings: totalSavings,
        annualSavings: totalSavings * 12,
        savingsPercentage:
          totalCurrentCost > 0
            ? (totalSavings / totalCurrentCost) * 100
            : 0,
      },
      createdAt: new Date(),
    };

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    const savedReport = await database
      .collection("reports")
      .insertOne(report);

    return NextResponse.json(
      {
        success: true,
        message: "Report saved successfully.",
        reportId: savedReport.insertedId.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Report saving error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save report.",
      },
      { status: 500 }
    );
  }
}
