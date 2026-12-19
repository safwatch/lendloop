"use client";

import { BarChart } from "@/components/charts/bar-chart";
import { Bar } from "@/components/charts/bar";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";

export interface CategoryBreakdownRow extends Record<string, unknown> {
  category: string;
  available: number;
  borrowed: number;
}

export function BoardAnalytics({
  data,
  loading = false,
}: {
  data: CategoryBreakdownRow[];
  loading?: boolean;
}) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Inventory by category
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Available vs. currently borrowed tools across the neighborhood
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--chart-1)]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[var(--chart-4)]" />
            Borrowed
          </span>
        </div>
      </div>

      <div className="w-full">
        <BarChart
          data={data}
          xDataKey="category"
          stacked
          stackGap={2}
          barWidth={40}
          aspectRatio="3.2 / 1"
          status={loading ? "loading" : undefined}
          margin={{ top: 12, right: 16, bottom: 32, left: 16 }}
        >
          <Grid horizontal numTicksRows={3} strokeDasharray="1,4" />
          <Bar dataKey="available" fill="var(--chart-1)" lineCap={4} />
          <Bar dataKey="borrowed" fill="var(--chart-4)" lineCap={4} />
          <BarXAxis showAllLabels />
          <ChartTooltip
            rows={(point) => [
              {
                color: "var(--chart-1)",
                label: "Available",
                value: Number(point.available ?? 0),
              },
              {
                color: "var(--chart-4)",
                label: "Borrowed",
                value: Number(point.borrowed ?? 0),
              },
            ]}
          />
        </BarChart>
      </div>
    </div>
  );
}
