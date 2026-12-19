
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { isValidBrowserId } from "@/lib/security";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const browserId = searchParams.get("browserId");

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid report ID." },
        { status: 400 }
      );
    }

    if (!isValidBrowserId(browserId)) {
      return NextResponse.json(
        { success: false, message: "Invalid browser identifier." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    const report = await database.collection("reports").findOne({
      _id: new ObjectId(id),
      browserId,
    });

    if (!report) {
      return NextResponse.json(
        { success: false, message: "Saved report not found." },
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
    console.error("Saved report retrieval error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve saved report." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }
    const browserId = body.browserId;

    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid report ID." },
        { status: 400 }
      );
    }

    if (!isValidBrowserId(browserId)) {
      return NextResponse.json(
        { success: false, message: "Invalid browser identifier." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    const result = await database.collection("reports").deleteOne({
      _id: new ObjectId(id),
      browserId,
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Saved report not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Saved report deleted successfully.",
    });
  } catch (error) {
    console.error("Saved report deletion error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to delete saved report." },
      { status: 500 }
    );
  }
}
