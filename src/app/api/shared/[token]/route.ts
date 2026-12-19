import { NextResponse } from "next/server";
import { createHash } from "crypto";
import clientPromise from "@/lib/mongodb";
import { isValidShareToken } from "@/lib/security";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    if (!isValidShareToken(token)) {
      return NextResponse.json(
        { success: false, message: "Invalid share link." },
        { status: 400 }
      );
    }

    const shareTokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    // Explicit projection guarantees PII (email, company, browserId) is never returned publicly.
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
      return NextResponse.json(
        { success: false, message: "Shared report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      report: {
        _id: report._id.toString(),
        workloads: report.workloads,
        totals: report.totals,
        createdAt: report.createdAt,
      },
    });
  } catch (error) {
    console.error("Shared report retrieval error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve shared report." },
      { status: 500 }
    );
  }
}
