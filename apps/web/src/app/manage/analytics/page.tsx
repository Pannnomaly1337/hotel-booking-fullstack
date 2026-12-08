"use client";

import { useState } from "react";
import { useAnalytics, useOperations } from "@/lib/hooks/use-analytics";
import { cn, formatTHB, apiErrorMessage } from "@/lib/utils";
import { Card, CardBody } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AnalyticsCharts } from "@/components/admin/analytics-charts";

const DAY_MS = 86400000;

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function preset(days: number) {
  const now = new Date();
  const toExcl = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  const from = new Date(toExcl.getTime() - days * DAY_MS);
  return { from: ymd(from), to: ymd(toExcl), days };
}

const PRESETS = [7, 30, 90];

export default function AnalyticsPage() {
  const [range, setRange] = useState(() => preset(30));
  const [cFrom, setCFrom] = useState("");
  const [cTo, setCTo] = useState("");

  const q = useAnalytics(range.from, range.to);
  const ops = useOperations();

  const applyCustom = () => {
    if (!cFrom || !cTo) return;
    const toExcl = ymd(new Date(new Date(`${cTo}T00:00:00Z`).getTime() + DAY_MS));
    setRange({ from: cFrom, to: toExcl, days: 0 });
  };

  return (
    <div className="space-y-6">
      {ops.data && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-fg">
              Operations
            </h2>
            <p className="text-xs text-faint">
              as of {new Date(ops.data.asOf).toLocaleString()}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Tile
              label="Available rooms"
              value={`${ops.data.rooms.available}/${ops.data.rooms.total}`}
              sub="free now"
            />
            <Tile
              label="Arrivals today"
              value={String(ops.data.today.arrivals)}
              sub="check-ins"
            />
            <Tile
              label="Departures today"
              value={String(ops.data.today.departures)}
              sub="check-outs"
            />
            <Tile
              label="Pending holds"
              value={String(ops.data.pendingHolds)}
              sub="awaiting payment"
            />
            <Tile
              label="Active staff"
              value={String(ops.data.activeStaff)}
              sub="enabled accounts"
            />
            <Tile
              label="Avg rating"
              value={
                ops.data.rating.average !== null
                  ? `${ops.data.rating.average}★`
                  : "—"
              }
              sub={`${ops.data.rating.count} reviews`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardBody>
                <p className="text-sm text-dim">Bookings this month</p>
                <div className="mt-1 flex items-baseline gap-3">
                  <p className="font-display text-2xl font-bold text-fg">
                    {ops.data.bookingsMoM.thisMonth}
                  </p>
                  <ChangeBadge pct={ops.data.bookingsMoM.changePct} />
                </div>
                <p className="mt-1 text-xs text-faint">
                  vs {ops.data.bookingsMoM.lastMonth} last month
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardBody className="space-y-3">
                <p className="text-sm text-dim">Top room types</p>
                {ops.data.topRoomTypes.length === 0 ? (
                  <p className="text-sm text-dim">No bookings yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {ops.data.topRoomTypes.map((t) => (
                      <li
                        key={t.roomTypeId}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-fg">{t.name}</span>
                        <span className="text-muted">{t.bookings} bookings</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-fg">
            Performance
          </h2>
          {q.data && (
            <p className="mt-1 text-sm text-dim">
              {q.data.range.from} → {q.data.range.to} · {q.data.range.nights}{" "}
              nights
            </p>
          )}
        </div>
        <div className="inline-flex rounded-xl border border-border bg-surface p-1">
          {PRESETS.map((d) => (
            <button
              key={d}
              onClick={() => setRange(preset(d))}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                range.days === d
                  ? "bg-brand text-ink"
                  : "text-dim hover:text-fg",
              )}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <Card>
        <CardBody className="flex flex-wrap items-end gap-4">
          <div className="space-y-1.5">
            <Label>From</Label>
            <Input
              type="date"
              value={cFrom}
              onChange={(e) => setCFrom(e.target.value)}
              className="w-44"
            />
          </div>
          <div className="space-y-1.5">
            <Label>To</Label>
            <Input
              type="date"
              value={cTo}
              onChange={(e) => setCTo(e.target.value)}
              className="w-44"
            />
          </div>
          <Button
            variant="secondary"
            onClick={applyCustom}
            disabled={!cFrom || !cTo}
          >
            Apply
          </Button>
        </CardBody>
      </Card>

      {q.isLoading && <p className="text-dim">Loading…</p>}
      {q.isError && (
        <p className="text-sm text-danger">
          {apiErrorMessage(q.error, "Could not load analytics")}
        </p>
      )}

      {q.data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile
              label="Occupancy"
              value={`${q.data.totals.occupancyPct}%`}
              sub={`${q.data.totals.roomNightsSold}/${q.data.totals.roomNightsAvailable} room-nights`}
            />
            <Tile
              label="ADR"
              value={formatTHB(q.data.totals.adr)}
              sub="avg rate per room sold"
            />
            <Tile
              label="RevPAR"
              value={formatTHB(q.data.totals.revpar)}
              sub="revenue per available room"
            />
            <Tile
              label="Room revenue"
              value={formatTHB(q.data.totals.roomRevenue)}
              sub={`${q.data.totals.bookings} bookings`}
            />
          </div>

          <AnalyticsCharts data={q.data} />

          <Card>
            <CardBody className="space-y-4">
              <p className="font-semibold text-fg">By room type</p>
              {q.data.byRoomType.length === 0 ? (
                <p className="text-sm text-dim">No sales in this range.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-dim">
                        <th className="pb-2 font-medium">Room type</th>
                        <th className="pb-2 text-right font-medium">
                          Nights sold
                        </th>
                        <th className="pb-2 text-right font-medium">Revenue</th>
                        <th className="pb-2 text-right font-medium">ADR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {q.data.byRoomType.map((r) => (
                        <tr key={r.roomTypeId} className="border-t border-border">
                          <td className="py-2 text-fg">{r.name}</td>
                          <td className="py-2 text-right text-muted">
                            {r.roomNightsSold}
                          </td>
                          <td className="py-2 text-right text-muted">
                            {formatTHB(r.revenue)}
                          </td>
                          <td className="py-2 text-right text-muted">
                            {formatTHB(r.adr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}

function ChangeBadge({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-xs text-faint">—</span>;
  const up = pct >= 0;
  return (
    <span
      className={cn(
        "text-xs font-semibold",
        up ? "text-success" : "text-danger",
      )}
    >
      {up ? "▲" : "▼"} {Math.abs(pct)}%
    </span>
  );
}

function Tile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <Card>
      <CardBody>
        <p className="text-sm text-dim">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold text-fg">{value}</p>
        {sub && <p className="mt-1 text-xs text-faint">{sub}</p>}
      </CardBody>
    </Card>
  );
}
