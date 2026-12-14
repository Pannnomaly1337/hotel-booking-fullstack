"use client";

import { useState } from "react";
import { BookingStatusBadge } from "@/components/booking-status";
import { cn } from "@/lib/utils";
import { useAllBookings } from "@/lib/hooks/use-staff";

const filters = [
  { label: "Arriving", value: "confirmed" },
  { label: "In-house", value: "checked_in" },
  { label: "All", value: "" },
];

export function BookingQueue({
  onSelect,
  activeId,
}: {
  onSelect: (id: string | null) => void;
  activeId: string | null;
}) {
  const [status, setStatus] = useState("checked_in");
  const [page, setPage] = useState(1);
  const { data, isLoading } = useAllBookings(status, page);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <h3 className="mb-3 text-sm font-semibold text-muted">Front desk queue</h3>

      <div className="mb-3 flex gap-2">
        {filters.map((f) => (
          <button
            key={f.value || "all"}
            onClick={() => {
              setStatus(f.value);
              setPage(1);
              onSelect(null);
            }}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              status === f.value
                ? "border-brand bg-brand/15 text-brand-light"
                : "border-border text-dim hover:text-fg",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-dim">Loading…</p>}
      {!isLoading && items.length === 0 && (
        <p className="text-sm text-dim">No bookings in this view.</p>
      )}

      <div className="max-h-96 space-y-2 overflow-auto">
        {items.map((b) => (
          <button
            key={b.id}
            onClick={() => onSelect(b.id)}
            className={cn(
              "w-full rounded-lg border px-3 py-2 text-left transition-colors",
              activeId === b.id
                ? "border-brand bg-brand/5"
                : "border-border hover:border-brand/50",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                {b.roomType?.name ?? "Room"} · {b.guestFirstName}{" "}
                {b.guestLastName}
              </span>
              <BookingStatusBadge status={b.status} />
            </div>
            <p className="text-xs text-dim">
              {b.confirmationNumber} · {b.checkIn.slice(0, 10)} →{" "}
              {b.checkOut.slice(0, 10)}
            </p>
          </button>
        ))}
      </div>

      {total > 0 && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-dim">
          <span>
            {total} booking{total > 1 ? "s" : ""} · page {page}/{totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-lg border border-border px-3 py-1 font-medium text-fg transition-colors hover:border-brand/50 disabled:opacity-40"
            >
              Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-lg border border-border px-3 py-1 font-medium text-fg transition-colors hover:border-brand/50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
