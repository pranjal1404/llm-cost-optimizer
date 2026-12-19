import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { createHash, randomBytes } from "crypto";
import clientPromise from "@/lib/mongodb";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isValidBrowserId } from "@/lib/security";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit("share-link", ip, 10, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, message: "Too many share link requests. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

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

    const shareToken = randomBytes(32).toString("hex");
    const shareTokenHash = createHash("sha256")
      .update(shareToken)
      .digest("hex");

    const result = await database.collection("reports").updateOne(
      { _id: new ObjectId(id), browserId },
      { $set: { shareTokenHash } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Saved report not found." },
        { status: 404 }
      );
    }

    const baseUrl = new URL(request.url).origin;
    const shareUrl = `${baseUrl}/shared/${shareToken}`;

    return NextResponse.json({
      success: true,
      message: "Share link generated successfully.",
      shareUrl,
    });
  } catch (error) {
    console.error("Share link generation error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to generate share link." },
      { status: 500 }
    );
  }
}
