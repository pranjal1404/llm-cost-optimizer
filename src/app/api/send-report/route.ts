
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { Resend } from "resend";
import clientPromise from "@/lib/mongodb";

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { success: false, message: "Resend API key is missing." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { email, reportId } = body;

    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address." },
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

    const report = await database.collection("reports").findOne({
      _id: new ObjectId(reportId),
    });

    if (!report) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    const totals = report.totals as {
      currentCost: number;
      optimizedCost: number;
      savings: number;
      annualSavings: number;
      savingsPercentage: number;
    };

    const workloads = report.workloads as Array<{
      workload: {
        model: string;
        provider: string;
        task: string;
      };
      result: {
        currentCost: number;
        optimizedCost: number;
        savings: number;
      };
    }>;

    const workloadRows = workloads
      .map(
        (item) => `
          <tr>
            <td>${escapeHtml(item.workload.model)}</td>
            <td>${escapeHtml(item.workload.provider)}</td>
            <td>${escapeHtml(item.workload.task)}</td>
            <td>$${Number(item.result.currentCost).toFixed(2)}</td>
            <td>$${Number(item.result.optimizedCost).toFixed(2)}</td>
            <td>$${Number(item.result.savings).toFixed(2)}</td>
          </tr>
        `
      )
      .join("");

    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from: "LLM Cost Optimizer <onboarding@resend.dev>",
      to: [email],
      subject: "Your LLM Cost Optimization Report",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:700px;margin:auto;color:#222;">
          <h1>Your LLM Cost Analysis</h1>

          <p>Your saved cost optimization report is ready.</p>

          <h2>Monthly Cost Summary</h2>

          <p>Current monthly cost:
            <strong>$${Number(totals.currentCost).toFixed(2)}</strong>
          </p>

          <p>Optimized monthly cost:
            <strong>$${Number(totals.optimizedCost).toFixed(2)}</strong>
          </p>

          <p>Monthly savings:
            <strong>$${Number(totals.savings).toFixed(2)}</strong>
          </p>

          <p>Annual savings:
            <strong>$${Number(totals.annualSavings).toFixed(2)}</strong>
          </p>

          <p>Estimated reduction:
            <strong>${Number(totals.savingsPercentage).toFixed(1)}%</strong>
          </p>

          <h2>Workload Breakdown</h2>

          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead>
              <tr style="background:#eeeeee;">
                <th style="padding:8px;text-align:left;">Model</th>
                <th style="padding:8px;text-align:left;">Provider</th>
                <th style="padding:8px;text-align:left;">Task</th>
                <th style="padding:8px;text-align:left;">Current</th>
                <th style="padding:8px;text-align:left;">Optimized</th>
                <th style="padding:8px;text-align:left;">Savings</th>
              </tr>
            </thead>
            <tbody>
              ${workloadRows}
            </tbody>
          </table>

          <p style="margin-top:25px;color:#777;font-size:12px;">
            This report contains estimated costs based on the workload
            information provided. Actual costs may vary.
          </p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend error:", error);

      return NextResponse.json(
        { success: false, message: "Unable to send the email." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Report emailed successfully.",
      emailId: data?.id,
    });
  } catch (error) {
    console.error("Email sending error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong while sending the report." },
      { status: 500 }
    );
  }
}
