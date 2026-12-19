import { NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import {
  aggregateTotals,
  calculateCost,
  calculateLeverBreakdown,
  CostResult,
  LeverBreakdown,
  Workload,
} from "@/lib/costEngine";
import {
  getRecommendations,
  ModelRecommendation,
} from "@/lib/recommendations";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isValidBrowserId, sanitizeWorkloadInput } from "@/lib/security";

type ReportWorkloadResult = {
  workload: Workload;
  result: CostResult;
  levers: LeverBreakdown;
  recommendations: ModelRecommendation[];
};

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

// POST: Save a new report (no email required; PII never stored on public report).
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit("reports-create", ip, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, message: "Too many reports created recently. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(body.workloads) ||
      body.workloads.length === 0 ||
      body.workloads.length > 20
    ) {
      return NextResponse.json(
        { success: false, message: "Provide between 1 and 20 valid workloads." },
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
      results = body.workloads.map((item: unknown, idx: number) => {
        const workload = sanitizeWorkloadInput(item, idx + 1);
        const result = calculateCost(workload);
        const levers = calculateLeverBreakdown(workload);
        const recommendations = getRecommendations(workload, 3);
        return { workload, result, levers, recommendations };
      });
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          message:
            error instanceof Error ? error.message : "Invalid workload data.",
        },
        { status: 400 }
      );
    }

    const totals = aggregateTotals(results.map((r) => r.levers));

    const shareToken = randomBytes(32).toString("hex");
    const shareTokenHash = createHash("sha256")
      .update(shareToken)
      .digest("hex");

    const report = {
      browserId,
      workloads: results,
      totals,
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
        shareToken,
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
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }
    const { browserId, reportId } = body;

    if (!isValidBrowserId(browserId)) {
      return NextResponse.json(
        { success: false, message: "Invalid browser identifier." },
        { status: 400 }
      );
    }

    if (typeof reportId !== "string" || !ObjectId.isValid(reportId)) {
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
