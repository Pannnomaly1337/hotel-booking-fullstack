import type { Metadata } from "next";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { RoomCard } from "@/components/room-card";
import { RoomsSearchForm } from "@/components/rooms-search-form";
import { serverFetch } from "@/lib/server-api";
import type { RoomTypeWithAvailability } from "@/lib/hooks/use-rooms";

export const metadata: Metadata = {
  title: "Rooms — Aurelia",
  description:
    "Browse every room type at Aurelia and check live availability for your dates.",
};

export default async function RoomsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (v: string | string[] | undefined) =>
    Array.isArray(v) ? (v[0] ?? "") : (v ?? "");

  const checkIn = str(sp.checkIn);
  const checkOut = str(sp.checkOut);
  const adults = str(sp.adults) || "2";
  const children = str(sp.children);
  const hasDates = Boolean(checkIn && checkOut);

  const carryParams = new URLSearchParams();
  if (checkIn) carryParams.set("checkIn", checkIn);
  if (checkOut) carryParams.set("checkOut", checkOut);
  if (adults) carryParams.set("adults", adults);
  const carry = carryParams.toString();

  let rooms: RoomTypeWithAvailability[] | null;
  if (hasDates) {
    const q = new URLSearchParams({ checkIn, checkOut, adults });
    if (children) q.set("children", children);
    rooms = await serverFetch<RoomTypeWithAvailability[]>(
      `/room-types/search?${q.toString()}`,
      { cache: "no-store" },
    );
  } else {
    rooms = await serverFetch<RoomTypeWithAvailability[]>("/room-types", {
      next: { revalidate: 60 },
    });
  }

  return (
    <>
      <SiteNav />
      <main className="px-6 py-10 md:px-18">
        <h1 className="mb-1 font-display text-3xl font-semibold">Our rooms</h1>
        <p className="mb-7 text-sm text-dim">
          {hasDates
            ? `Availability for ${checkIn} → ${checkOut}`
            : "Browse all room types"}
        </p>

        <RoomsSearchForm initial={{ checkIn, checkOut, adults }} />

        {rooms === null ? (
          <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
            Couldn&apos;t load rooms. Make sure the API is running, then try
            again.
          </p>
        ) : rooms.length === 0 ? (
          <p className="text-dim">No room types match these dates.</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} query={carry} />
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
