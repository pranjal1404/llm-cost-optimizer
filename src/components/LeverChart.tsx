"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type LeverChartData = {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  }).format(value);
}

const COLORS = ["#145a32", "#2d7a4d", "#5b9a72", "#8bb89b"];

export default function LeverChart({ data }: { data: LeverChartData }) {
  const rows = [
    { name: "Model downgrade", value: Number(data.downgradeSavings.toFixed(2)) },
    { name: "Prompt caching", value: Number(data.cachingSavings.toFixed(2)) },
    { name: "Batch pricing", value: Number(data.batchSavings.toFixed(2)) },
    { name: "Easy-tier routing", value: Number(data.routingSavings.toFixed(2)) },
  ];

  const total = rows.reduce((sum, r) => sum + r.value, 0);

  if (total <= 0) {
    return (
      <p className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
        No incremental self-serve savings detected for the entered workload and levers.
      </p>
    );
  }

  return (
    <div>
      <div className="h-60 w-full" role="img" aria-label="Monthly savings contribution by optimization lever">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={false}
              stroke="var(--border)"
            />
            <XAxis
              type="number"
              tickFormatter={(v) => `$${v}`}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              axisLine={{ stroke: "var(--border)" }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={132}
              tick={{ fill: "var(--foreground)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--surface-muted)" }}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "6px",
                color: "var(--foreground)",
                fontSize: "12px",
              }}
              formatter={(value) => [
                `${formatCurrency(Number(value ?? 0))} / mo`,
                "Incremental savings",
              ]}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={28}>
              {rows.map((entry, idx) => (
                <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Screen-reader and print friendly breakdown */}
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-4">
        {rows.map((row) => (
          <div key={row.name}>
            <dt className="text-xs text-[var(--muted)]">{row.name}</dt>
            <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-[var(--foreground)]">
              {formatCurrency(row.value)}/mo
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
