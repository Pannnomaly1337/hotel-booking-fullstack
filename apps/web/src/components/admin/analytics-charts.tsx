"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsOverview } from "@/lib/hooks/use-analytics";
import { Card, CardBody } from "@/components/ui/card";
import { cn, formatTHB } from "@/lib/utils";

const BRAND = "#8e6ef2";
const BRAND_LIGHT = "#b6a2f7";
const GRID = "#241b3a";
const AXIS = "#8e8aa0";

type Metric = "revenue" | "occupancyPct";

const METRICS: { id: Metric; label: string }[] = [
  { id: "revenue", label: "Revenue" },
  { id: "occupancyPct", label: "Occupancy" },
];

function shortDate(d: string): string {
  return d.slice(5);
}

export function AnalyticsCharts({ data }: { data: AnalyticsOverview }) {
  const [metric, setMetric] = useState<Metric>("revenue");

  const fmtY = (v: number) =>
    metric === "revenue" ? `฿${Math.round(v / 1000)}k` : `${v}%`;
  const fmtVal = (v: number) =>
    metric === "revenue" ? formatTHB(v) : `${v}%`;

  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-fg">Daily trend</p>
            <div className="inline-flex rounded-lg border border-border bg-inset p-1">
              {METRICS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMetric(m.id)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-semibold transition-colors",
                    metric === m.id
                      ? "bg-brand text-ink"
                      : "text-dim hover:text-fg",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <ResponsiveContainer width="100%" height={260}>
            <AreaChart
              data={data.daily}
              margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
            >
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BRAND} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={BRAND} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                tick={{ fill: AXIS, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: GRID }}
                minTickGap={24}
              />
              <YAxis
                tickFormatter={fmtY}
                tick={{ fill: AXIS, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip
                cursor={{ stroke: GRID }}
                content={({ active, payload, label }) =>
                  active && payload && payload.length ? (
                    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
                      <p className="text-dim">{label}</p>
                      <p className="font-semibold text-fg">
                        {fmtVal(Number(payload[0].value))}
                      </p>
                    </div>
                  ) : null
                }
              />
              <Area
                type="monotone"
                dataKey={metric}
                stroke={BRAND_LIGHT}
                strokeWidth={2}
                fill="url(#trendFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-4">
          <p className="font-semibold text-fg">Revenue by room type</p>
          {data.byRoomType.length === 0 ? (
            <p className="text-sm text-dim">No sales in this range.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={data.byRoomType}
                margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
              >
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: AXIS, fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: GRID }}
                />
                <YAxis
                  tickFormatter={(v: number) => `฿${Math.round(v / 1000)}k`}
                  tick={{ fill: AXIS, fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                />
                <Tooltip
                  cursor={{ fill: "rgba(142,110,242,0.08)" }}
                  content={({ active, payload }) =>
                    active && payload && payload.length ? (
                      <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
                        <p className="font-semibold text-fg">
                          {payload[0].payload.name}
                        </p>
                        <p className="text-muted">
                          {formatTHB(payload[0].payload.revenue)} ·{" "}
                          {payload[0].payload.roomNightsSold} nights
                        </p>
                        <p className="text-muted">
                          ADR {formatTHB(payload[0].payload.adr)}
                        </p>
                      </div>
                    ) : null
                  }
                />
                <Bar dataKey="revenue" fill={BRAND} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
