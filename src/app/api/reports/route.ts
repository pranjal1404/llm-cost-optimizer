
import { NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { ObjectId } from "mongodb";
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

function isValidBrowserId(browserId: unknown): browserId is string {
  return (
    typeof browserId === "string" &&
    /^[a-f0-9-]{36}$/i.test(browserId)
  );
}

// GET: Retrieve saved reports for this browser.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const browserId = searchParams.get("browserId");

    if (!isValidBrowserId(browserId)) {
      return NextResponse.json(
        { success: false, message: "Invalid browser identifier." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    const reports = await database
      .collection("reports")
      .find(
        { browserId },
        {
          projection: {
            workloads: 1,
            totals: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      success: true,
      reports: reports.map((report) => ({
        _id: report._id.toString(),
        workloads: report.workloads,
        totals: report.totals,
        createdAt: report.createdAt,
      })),
    });
  } catch (error) {
    console.error("Report history retrieval error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve saved reports." },
      { status: 500 }
    );
  }
}

// POST: Save a new report.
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

    const browserId = body.browserId;

    if (!isValidBrowserId(browserId)) {
      return NextResponse.json(
        { success: false, message: "Invalid browser identifier." },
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
      (total, item) => total + item.result.currentCost,
      0
    );

    const totalOptimizedCost = results.reduce(
      (total, item) => total + item.result.optimizedCost,
      0
    );

    const totalSavings = results.reduce(
      (total, item) => total + item.result.savings,
      0
    );

    const shareToken = randomBytes(32).toString("hex");

    const shareTokenHash = createHash("sha256")
      .update(shareToken)
      .digest("hex");

    const report = {
      browserId,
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
      shareTokenHash,
      createdAt: new Date(),
    };

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    const savedReport = await database
      .collection("reports")
      .insertOne(report);

    const baseUrl = new URL(request.url).origin;
    const shareUrl = `${baseUrl}/shared/${shareToken}`;

    return NextResponse.json(
      {
        success: true,
        message: "Report saved successfully.",
        reportId: savedReport.insertedId.toString(),
        shareUrl,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Report saving error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save report." },
      { status: 500 }
    );
  }
}

// DELETE: Delete a saved report belonging to this browser.
export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    const { browserId, reportId } = body;

    if (!isValidBrowserId(browserId)) {
      return NextResponse.json(
        { success: false, message: "Invalid browser identifier." },
        { status: 400 }
      );
    }

    if (
      typeof reportId !== "string" ||
      !ObjectId.isValid(reportId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid report ID." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    const result = await database.collection("reports").deleteOne({
      _id: new ObjectId(reportId),
      browserId,
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Report deleted successfully.",
    });
  } catch (error) {
    console.error("Report deletion error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to delete report." },
      { status: 500 }
    );
  }
}
