
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { createHash, randomBytes } from "crypto";
import clientPromise from "@/lib/mongodb";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { browserId } = await request.json();

    // Validate report ID
    if (!ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid report ID." },
        { status: 400 }
      );
    }

    // Validate browser identifier
    if (
      !browserId ||
      typeof browserId !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(browserId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid browser identifier." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const database = client.db("llm_cost_optimizer");

    // Generate a secure random share token
    const shareToken = randomBytes(32).toString("hex");

    // Store only the SHA-256 hash
    const shareTokenHash = createHash("sha256")
      .update(shareToken)
      .digest("hex");

    // Update only the report owned by this browser
    const result = await database.collection("reports").updateOne(
      {
        _id: new ObjectId(id),
        browserId,
      },
      {
        $set: { shareTokenHash },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Saved report not found." },
        { status: 404 }
      );
    }

    // Generate the public share URL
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
