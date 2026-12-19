import { ImageResponse } from "next/og";
import { getPublicSharedReport } from "@/lib/sharedReport";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";
export const alt = "TokenTally LLM Cost Audit Report";

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const report = await getPublicSharedReport(token);

  const annualSavings = report?.totals.annualSavings ?? 0;
  const monthlySavings = report?.totals.savings ?? 0;
  const currentCost = report?.totals.currentCost ?? 0;
  const optimizedCost = report?.totals.optimizedCost ?? 0;
  const pct = report?.totals.savingsPercentage ?? 0;
  const models = report
    ? Array.from(new Set(report.workloads.map((w) => w.workload.model))).slice(0, 3)
    : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fafaf8",
          color: "#141413",
          padding: "64px",
          border: "12px solid #141413",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "18px",
                height: "18px",
                backgroundColor: "#145a32",
                borderRadius: "2px",
              }}
            />
            <span style={{ fontSize: "28px", fontWeight: 700 }}>
              TokenTally
            </span>
            <span style={{ fontSize: "22px", color: "#5c5b57" }}>
              by Meterline
            </span>
          </div>
          <span
            style={{
              fontSize: "18px",
              color: "#5c5b57",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            LLM Cost Audit
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {report ? (
            <>
              <span style={{ fontSize: "26px", color: "#5c5b57" }}>
                {monthlySavings >= 50
                  ? "Identified annual savings"
                  : "Current stack assessment"}
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: "24px",
                }}
              >
                <span
                  style={{
                    fontSize: "104px",
                    fontWeight: 800,
                    letterSpacing: "-0.04em",
                    color: monthlySavings >= 50 ? "#145a32" : "#141413",
                  }}
                >
                  {monthlySavings >= 50 ? formatUsd(annualSavings) : "Already lean"}
                </span>
                {monthlySavings >= 50 && (
                  <span style={{ fontSize: "34px", color: "#5c5b57" }}>
                    / year ({pct.toFixed(0)}% lower)
                  </span>
                )}
              </div>
              <span style={{ fontSize: "24px", color: "#5c5b57" }}>
                {formatUsd(currentCost)}/mo → {formatUsd(optimizedCost)}/mo
                {models.length > 0 ? ` · ${models.join(", ")}` : ""}
              </span>
            </>
          ) : (
            <span style={{ fontSize: "64px", fontWeight: 800 }}>
              Shared LLM Cost Audit
            </span>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #e4e2dc",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#5c5b57",
          }}
        >
          <span>Deterministic math · No login · PII stripped</span>
          <span>Run your own audit →</span>
        </div>
      </div>
    ),
    size
  );
}
