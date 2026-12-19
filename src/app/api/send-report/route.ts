import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { Resend } from "resend";
import clientPromise from "@/lib/mongodb";
import { leadSchema } from "@/lib/workloadSchema";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { escapeHtml, sanitizeShareUrl } from "@/lib/security";

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

export async function POST(request: Request) {
  try {
    // 1. Per-IP rate limiting on lead form (5 submissions per 10 minutes)
    const ip = getClientIp(request);
    const rate = checkRateLimit("send-report", ip, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many email requests from this IP. Please try again in a few minutes.",
        },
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
    const { reportId, shareUrl } = body;

    // 2. Validate lead fields
    const leadResult = leadSchema.safeParse({
      email: body.email,
      company: body.company,
      role: body.role,
      monthlySpendBand: body.monthlySpendBand,
      alertOptIn: body.alertOptIn,
    });

    if (!leadResult.success) {
      const firstIssue = leadResult.error.issues[0]?.message ?? "Please check your details.";
      return NextResponse.json(
        { success: false, message: firstIssue },
        { status: 400 }
      );
    }

    const lead = leadResult.data;

    if (typeof reportId !== "string" || !ObjectId.isValid(reportId)) {
      return NextResponse.json(
        { success: false, message: "Invalid report ID." },
        { status: 400 }
      );
    }

    // Only allow links matching exact same origin + `/shared/<64-hex-token>`
    const safeShareUrl = sanitizeShareUrl(shareUrl, new URL(request.url).origin);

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
      meterlineDiscountSavings?: number;
    };

    // 3. Persist lead separately from the public report so email/company are NEVER exposed on /shared/[token]
    await database.collection("leads").insertOne({
      email: lead.email,
      company: lead.company || null,
      role: lead.role || null,
      monthlySpendBand: lead.monthlySpendBand || null,
      alertOptIn: Boolean(lead.alertOptIn),
      reportId: new ObjectId(reportId),
      monthlySavingsUsd: Number(totals.savings) || 0,
      annualSavingsUsd: Number(totals.annualSavings) || 0,
      highValueLead: (Number(totals.savings) || 0) >= 1000,
      createdAt: new Date(),
    });

    // 4. Send transactional email via Resend
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: true,
          leadSaved: true,
          emailSent: false,
          message:
            "Your details and report were saved. Email delivery is disabled in this environment (missing RESEND_API_KEY).",
        },
        { status: 200 }
      );
    }

    const workloads = report.workloads as Array<{
      workload: { model: string; provider: string; task: string };
      result: { currentCost: number; optimizedCost: number; savings: number };
      levers?: {
        baselineCost: number;
        selfServeOptimizedCost: number;
        totalSelfServeSavings: number;
        targetModel: string;
      };
    }>;

    const workloadRows = workloads
      .map((item) => {
        const current = item.levers?.baselineCost ?? item.result.currentCost;
        const optimized = item.levers?.selfServeOptimizedCost ?? item.result.optimizedCost;
        const savings = item.levers?.totalSelfServeSavings ?? item.result.savings;
        return `
          <tr style="border-bottom:1px solid #e4e2dc;">
            <td style="padding:10px 8px;">${escapeHtml(item.workload.model)}</td>
            <td style="padding:10px 8px;">${escapeHtml(item.workload.task)}</td>
            <td style="padding:10px 8px;text-align:right;font-variant-numeric:tabular-nums;">${formatMoney(current)}</td>
            <td style="padding:10px 8px;text-align:right;font-variant-numeric:tabular-nums;">${formatMoney(optimized)}</td>
            <td style="padding:10px 8px;text-align:right;font-variant-numeric:tabular-nums;color:#145a32;font-weight:600;">${formatMoney(savings)}</td>
          </tr>
        `;
      })
      .join("");

    const linkBlock = safeShareUrl
      ? `<p style="margin:24px 0;">
           <a href="${escapeHtml(safeShareUrl)}" style="display:inline-block;background:#141413;color:#fafaf8;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;">
             Open your shareable report
           </a>
         </p>
         <p style="font-size:12px;color:#6b6a66;">Email and company name are stripped from the public link: ${escapeHtml(safeShareUrl)}</p>`
      : "";

    const meterlineBlock =
      totals.savings >= 1000
        ? `<div style="margin-top:20px;padding:16px;background:#f2f7f3;border:1px solid #cde2d3;border-radius:8px;">
             <p style="margin:0;font-size:14px;color:#145a32;"><strong>High-savings workload detected.</strong> With committed capacity via Meterline (20% off list price) plus routed execution, your team could unlock even further savings. Reply to this email to book a 15-minute review.</p>
           </div>`
        : "";

    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "TokenTally by Meterline <onboarding@resend.dev>",
      to: [lead.email],
      subject: totals.savings >= 50
        ? `Your LLM Cost Audit — ${formatMoney(totals.annualSavings)}/yr potential savings`
        : "Your LLM Cost Audit — stack check summary",
      html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;max-width:640px;margin:auto;color:#141413;background:#fafaf8;padding:28px;border:1px solid #e4e2dc;border-radius:10px;">
          <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#6b6a66;">TokenTally by Meterline</p>
          <h1 style="margin:0 0 18px;font-size:24px;font-weight:700;">Your LLM Cost Audit</h1>

          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background:#ffffff;border:1px solid #e4e2dc;border-radius:8px;">
            <tr>
              <td style="padding:14px 16px;">
                <div style="font-size:12px;color:#6b6a66;">Current monthly</div>
                <div style="font-size:20px;font-weight:700;margin-top:4px;">${formatMoney(totals.currentCost)}</div>
              </td>
              <td style="padding:14px 16px;border-left:1px solid #e4e2dc;">
                <div style="font-size:12px;color:#6b6a66;">Optimized monthly</div>
                <div style="font-size:20px;font-weight:700;margin-top:4px;">${formatMoney(totals.optimizedCost)}</div>
              </td>
              <td style="padding:14px 16px;border-left:1px solid #e4e2dc;background:#f2f7f3;">
                <div style="font-size:12px;color:#145a32;">Annual savings</div>
                <div style="font-size:20px;font-weight:700;color:#145a32;margin-top:4px;">${formatMoney(totals.annualSavings)}</div>
              </td>
            </tr>
          </table>

          ${linkBlock}
          ${meterlineBlock}

          <h2 style="font-size:15px;margin:28px 0 10px;">Workload breakdown</h2>
          <table style="width:100%;border-collapse:collapse;font-size:13px;background:#ffffff;border:1px solid #e4e2dc;">
            <thead>
              <tr style="background:#f3f2ee;text-align:left;">
                <th style="padding:8px;">Model</th>
                <th style="padding:8px;">Task</th>
                <th style="padding:8px;text-align:right;">Current</th>
                <th style="padding:8px;text-align:right;">Optimized</th>
                <th style="padding:8px;text-align:right;">Savings</th>
              </tr>
            </thead>
            <tbody>
              ${workloadRows}
            </tbody>
          </table>

          <p style="margin-top:24px;color:#6b6a66;font-size:12px;line-height:1.5;">
            Estimates are deterministic calculations from published provider rates. Validate output quality on real prompts before switching models.
          </p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend error:", error);
      return NextResponse.json(
        {
          success: false,
          leadSaved: true,
          message:
            "Your report link and details were saved, though email delivery failed (check Resend domain verification).",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      leadSaved: true,
      emailSent: true,
      message: "Report link emailed successfully.",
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
