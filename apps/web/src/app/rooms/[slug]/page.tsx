import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { RoomGallery } from "@/components/room-gallery";
import { BookingColumn } from "@/components/booking-panel";
import { ReviewsSection } from "@/components/room-reviews";
import { serverFetch } from "@/lib/server-api";
import type { RoomType } from "@repo/types";
import type { RoomReviews } from "@/lib/hooks/use-reviews";

const getRoom = cache((slug: string) =>
  serverFetch<RoomType>(`/room-types/${slug}`, {
    next: { revalidate: 60 },
  }),
);

const str = (v: string | string[] | undefined) =>
  Array.isArray(v) ? (v[0] ?? "") : (v ?? "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const room = await getRoom(slug);
  if (!room)
    return {
      title: "Room not found — Aurelia",
      description: "This room is unavailable. Browse all rooms at Aurelia.",
    };
  return {
    title: `${room.name} — Aurelia`,
    description:
      room.description?.slice(0, 160) ?? `Book the ${room.name} at Aurelia.`,
  };
}

export default async function RoomDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const prefill = {
    checkIn: str(sp.checkIn),
    checkOut: str(sp.checkOut),
    adults: str(sp.adults) || "2",
  };

  const room = await getRoom(slug);

  const qs = new URLSearchParams();
  if (prefill.checkIn) qs.set("checkIn", prefill.checkIn);
  if (prefill.checkOut) qs.set("checkOut", prefill.checkOut);
  if (prefill.adults) qs.set("adults", prefill.adults);
  const qsStr = qs.toString();
  const signInHref = `/login?next=${encodeURIComponent(
    `/rooms/${slug}${qsStr ? `?${qsStr}` : ""}`,
  )}`;

  const reviews = room
    ? await serverFetch<RoomReviews>(
        `/reviews?roomTypeId=${encodeURIComponent(room.id)}`,
        { next: { revalidate: 60 } },
      )
    : null;

  return (
    <>
      <SiteNav />
      {!room ? (
        <div className="px-6 py-16 md:px-18">
          <p className="text-danger">Room not found.</p>
          <Link href="/rooms" className="mt-3 inline-block text-brand">
            ← Back to rooms
          </Link>
        </div>
      ) : (
        <main className="grid grid-cols-1 gap-10 px-6 py-10 md:px-18 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <RoomGallery images={room.images} alt={room.name} />
            <h1 className="font-display text-3xl font-semibold">{room.name}</h1>
            <p className="mt-1 text-sm text-dim">
              {room.bedType} · {room.sizeSqm} sqm · up to {room.maxAdults} adults
              / {room.maxChildren} children
            </p>
            <p className="mt-5 leading-relaxed text-muted">{room.description}</p>

            {room.amenities?.length > 0 && (
              <div className="mt-8">
                <h2 className="mb-3 font-display text-lg font-semibold">
                  Amenities
                </h2>
                <ul className="grid grid-cols-2 gap-2 text-sm text-muted">
                  {room.amenities.map((a) => (
                    <li key={a} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-brand-light" /> {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ReviewsSection
              roomTypeId={room.id}
              initialData={reviews ?? undefined}
            />
          </div>

          <BookingColumn room={room} prefill={prefill} signInHref={signInHref} />
        </main>
      )}
      <SiteFooter />
    </>
  );
}