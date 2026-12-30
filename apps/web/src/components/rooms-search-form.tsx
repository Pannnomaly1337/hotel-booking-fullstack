"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function RoomsSearchForm({
  initial,
}: {
  initial: { checkIn: string; checkOut: string; adults: string };
}) {
  const router = useRouter();
  const [f, setF] = useState(initial);

  const applyFilter = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (f.checkIn) p.set("checkIn", f.checkIn);
    if (f.checkOut) p.set("checkOut", f.checkOut);
    p.set("adults", f.adults);
    router.push(`/rooms?${p.toString()}`);
  };

  const field =
    "rounded-lg border border-border-2 bg-surface px-3.5 py-2.5 text-sm text-fg outline-none focus:border-brand";

  return (
    <form
      onSubmit={applyFilter}
      className="mb-9 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface p-4"
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-faint">
          Check-in
        </span>
        <input
          type="date"
          value={f.checkIn}
          onChange={(e) => setF({ ...f, checkIn: e.target.value })}
          className={field}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-faint">
          Check-out
        </span>
        <input
          type="date"
          value={f.checkOut}
          onChange={(e) => setF({ ...f, checkOut: e.target.value })}
          className={field}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-faint">
          Guests
        </span>
        <select
          value={f.adults}
          onChange={(e) => setF({ ...f, adults: e.target.value })}
          className={field}
        >
          <option value="1">1 guest</option>
          <option value="2">2 guests</option>
          <option value="3">3 guests</option>
          <option value="4">4 guests</option>
        </select>
      </label>
      <Button type="submit" size="md">
        Check availability
      </Button>
    </form>
  );
}
