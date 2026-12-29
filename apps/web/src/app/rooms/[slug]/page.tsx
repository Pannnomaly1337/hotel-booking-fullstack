"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AxiosError } from "axios";
import { Check } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, formatTHB } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import { useRoomType, type RoomTypeWithAvailability } from "@/lib/hooks/use-rooms";
import { useCreateBooking } from "@/lib/hooks/use-bookings";
import { usePricingQuote } from "@/lib/hooks/use-pricing";
import { PricePreview } from "@/components/price-preview";
import { useRoomReviews } from "@/lib/hooks/use-reviews";
import { StarRating } from "@/components/star-rating";
import { RoomGallery } from "@/components/room-gallery";
import type { PublicUser } from "@repo/types";

function makeSchema(maxAdults: number, maxChildren: number) {
  return z
    .object({
      checkIn: z.string().min(1, "Required"),
      checkOut: z.string().min(1, "Required"),
      adults: z.coerce
        .number()
        .min(1, "At least 1 adult")
        .max(maxAdults, `This room holds up to ${maxAdults} adults`),
      children: z.coerce
        .number()
        .min(0)
        .max(
          maxChildren,
          maxChildren > 0
            ? `This room holds up to ${maxChildren} children`
            : "This room does not allow children",
        ),
      guestFirstName: z.string().min(1, "Required"),
      guestLastName: z.string().min(1, "Required"),
      guestEmail: z.string().email("Invalid email"),
      guestPhone: z.string().min(1, "Required"),
      specialRequest: z.string().optional(),
    })
    .refine((d) => d.checkOut > d.checkIn, {
      message: "Check-out must be after check-in",
      path: ["checkOut"],
    });
}
type FormValues = z.infer<ReturnType<typeof makeSchema>>;

function BookingPanel({
  room,
  user,
  prefill,
}: {
  room: RoomTypeWithAvailability;
  user: PublicUser;
  prefill: { checkIn: string; checkOut: string; adults: string };
}) {
  const router = useRouter();
  const createBooking = useCreateBooking();
  const [err, setErr] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [drift, setDrift] = useState<{
    bookingId: string;
    was: string;
    now: string;
  } | null>(null);

  const schema = useMemo(
    () => makeSchema(room.maxAdults, room.maxChildren),
    [room.maxAdults, room.maxChildren],
  );

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      checkIn: prefill.checkIn,
      checkOut: prefill.checkOut,
      adults: Math.min(Number(prefill.adults) || 1, room.maxAdults),
      children: 0,
      guestFirstName: user.firstName,
      guestLastName: user.lastName,
      guestEmail: user.email,
      guestPhone: user.phone ?? "",
      specialRequest: "",
    },
  });

  const checkIn = watch("checkIn");
  const checkOut = watch("checkOut");
  const quote = usePricingQuote(room.id, checkIn, checkOut);

  const onSubmit = async (v: FormValues) => {
    setErr(null);
    setDrift(null);
    try {
      const previewSubtotal = quote.data?.roomSubtotal;
      const booking = await createBooking.mutateAsync({
        roomTypeId: room.id,
        ...v,
        policyAccepted: agreed,
      });
      if (
        previewSubtotal != null &&
        Number(previewSubtotal) !== Number(booking.roomSubtotal)
      ) {
        setDrift({
          bookingId: booking.id,
          was: previewSubtotal,
          now: booking.roomSubtotal,
        });
        return;
      }
      router.push(`/bookings/${booking.id}`);
    } catch (e) {
      const msg =
        (e as AxiosError<{ message?: string }>)?.response?.data?.message ??
        "Could not create booking";
      setErr(Array.isArray(msg) ? msg[0] : String(msg));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {err && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          {err}
        </p>
      )}
      <div className="flex gap-3">
        <div className="flex-1 space-y-2">
          <Label htmlFor="checkIn">Check-in</Label>
          <Input id="checkIn" type="date" {...register("checkIn")} />
          {errors.checkIn && (
            <p className="text-xs text-danger">{errors.checkIn.message}</p>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <Label htmlFor="checkOut">Check-out</Label>
          <Input id="checkOut" type="date" {...register("checkOut")} />
          {errors.checkOut && (
            <p className="text-xs text-danger">{errors.checkOut.message}</p>
          )}
        </div>
      </div>
      <div className="flex gap-3">
        <div className="flex-1 space-y-2">
          <Label htmlFor="adults">Adults</Label>
          <Input
            id="adults"
            type="number"
            min={1}
            max={room.maxAdults}
            {...register("adults")}
          />
          {errors.adults ? (
            <p className="text-xs text-danger">{errors.adults.message}</p>
          ) : (
            <p className="text-xs text-faint">
              Up to {room.maxAdults} {room.maxAdults === 1 ? "adult" : "adults"}
            </p>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <Label htmlFor="children">Children</Label>
          <Input
            id="children"
            type="number"
            min={0}
            max={room.maxChildren}
            disabled={room.maxChildren === 0}
            {...register("children")}
          />
          {errors.children ? (
            <p className="text-xs text-danger">{errors.children.message}</p>
          ) : (
            <p className="text-xs text-faint">
              {room.maxChildren > 0
                ? `Up to ${room.maxChildren} ${
                    room.maxChildren === 1 ? "child" : "children"
                  }`
                : "Not allowed"}
            </p>
          )}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="guestFirstName">Guest name</Label>
        <div className="flex gap-3">
          <Input
            id="guestFirstName"
            placeholder="First"
            {...register("guestFirstName")}
          />
          <Input placeholder="Last" {...register("guestLastName")} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="guestEmail">Email</Label>
        <Input id="guestEmail" type="email" {...register("guestEmail")} />
        {errors.guestEmail && (
          <p className="text-xs text-danger">{errors.guestEmail.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="guestPhone">Phone</Label>
        <Input id="guestPhone" {...register("guestPhone")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="specialRequest">Special request (optional)</Label>
        <Input id="specialRequest" {...register("specialRequest")} />
      </div>

      {quote.data ? (
        <PricePreview quote={quote.data} />
      ) : quote.isFetching ? (
        <p className="text-center text-xs text-faint">Calculating price…</p>
      ) : (
        <p className="text-center text-xs text-faint">
          Pick your dates to see the price.
        </p>
      )}

      {drift ? (
        <div className="space-y-3 rounded-lg border border-brand/40 bg-brand/10 p-3">
          <p className="text-sm text-fg">
            The price changed while you were booking — room subtotal went from{" "}
            <span className="text-faint line-through">{formatTHB(drift.was)}</span>{" "}
            to{" "}
            <span className="font-semibold text-brand-light">
              {formatTHB(drift.now)}
            </span>
            . Your room is held at the current price — review the full total
            before you pay.
          </p>
          <Button
            type="button"
            className="w-full"
            onClick={() => router.push(`/bookings/${drift.bookingId}`)}
          >
            Review & pay
          </Button>
        </div>
      ) : (
        <>
          <label className="flex items-start gap-3 rounded-lg border border-border-2 bg-surface/50 p-3 text-xs text-dim">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
            />
            <span>
              I understand the cancellation policy: full refund if cancelled 7+
              days before check-in, 50% within 3–6 days, and no refund within 2
              days of check-in.
            </span>
          </label>
          <Button
            type="submit"
            className="w-full"
            disabled={createBooking.isPending || !agreed}
          >
            {createBooking.isPending ? "Reserving…" : "Reserve"}
          </Button>
        </>
      )}
    </form>
  );
}

type ReviewSort = "newest" | "highest" | "lowest";

function StarChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition-colors",
        active
          ? "border-brand bg-brand/15 text-brand-light"
          : "border-border-2 text-dim hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function RoomReviews({ roomTypeId }: { roomTypeId: string }) {
  const { data, isLoading } = useRoomReviews(roomTypeId);
  const [star, setStar] = useState<number | null>(null);
  const [sort, setSort] = useState<ReviewSort>("newest");

  const visible = useMemo(() => {
    const items = data?.items ?? [];
    const filtered = star ? items.filter((r) => r.rating === star) : items;
    return [...filtered].sort((a, b) => {
      if (sort === "highest") return b.rating - a.rating;
      if (sort === "lowest") return a.rating - b.rating;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [data?.items, star, sort]);

  if (isLoading) return null;

  const hasReviews = !!data && data.count > 0;

  return (
    <div className="mt-8">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="font-display text-lg font-semibold">Guest reviews</h2>
        {hasReviews && (
          <>
            <StarRating value={Math.round(data.average ?? 0)} readOnly size="sm" />
            <span className="text-sm text-dim">
              {(data.average ?? 0).toFixed(1)} · {data.count} review
              {data.count > 1 ? "s" : ""}
            </span>
          </>
        )}
      </div>

      {!hasReviews ? (
        <p className="text-sm text-dim">No reviews yet.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <StarChip active={star === null} onClick={() => setStar(null)}>
              All
            </StarChip>
            {[5, 4, 3, 2, 1].map((s) => (
              <StarChip key={s} active={star === s} onClick={() => setStar(s)}>
                {s}★
              </StarChip>
            ))}
            <select
              className="ml-auto rounded-lg border border-border-2 bg-surface px-3 py-1.5 text-sm text-fg outline-none focus:border-brand"
              value={sort}
              onChange={(e) => setSort(e.target.value as ReviewSort)}
            >
              <option value="newest">Newest</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </div>

          {visible.length === 0 ? (
            <p className="text-sm text-dim">No {star}★ reviews yet.</p>
          ) : (
            <ul className="space-y-3">
              {visible.map((r) => (
                <li
                  key={r.id}
                  className="rounded-xl border border-border bg-surface p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StarRating value={r.rating} readOnly size="sm" />
                      <span className="text-sm font-semibold text-fg">
                        {r.booker.firstName}
                      </span>
                    </div>
                    <span className="text-xs text-faint">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {r.comment && (
                    <p className="mt-2 text-sm text-muted">{r.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function RoomDetailContent() {
  const { slug } = useParams<{ slug: string }>();
  const sp = useSearchParams();
  const { user } = useAuth();
  const { data: room, isLoading, isError } = useRoomType(slug);

  const prefill = {
    checkIn: sp.get("checkIn") ?? "",
    checkOut: sp.get("checkOut") ?? "",
    adults: sp.get("adults") ?? "2",
  };

  const qs = sp.toString();
  const signInHref = `/login?next=${encodeURIComponent(
    `/rooms/${slug}${qs ? `?${qs}` : ""}`,
  )}`;

  if (isLoading)
    return <div className="px-6 py-16 text-dim md:px-18">Loading room…</div>;
  if (isError || !room)
    return (
      <div className="px-6 py-16 md:px-18">
        <p className="text-danger">Room not found.</p>
        <Link href="/rooms" className="mt-3 inline-block text-brand">
          ← Back to rooms
        </Link>
      </div>
    );

  return (
    <main className="grid grid-cols-1 gap-10 px-6 py-10 md:px-18 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <RoomGallery images={room.images} alt={room.name} />
        <h1 className="font-display text-3xl font-semibold">{room.name}</h1>
        <p className="mt-1 text-sm text-dim">
          {room.bedType} · {room.sizeSqm} sqm · up to {room.maxAdults} adults /{" "}
          {room.maxChildren} children
        </p>
        <p className="mt-5 leading-relaxed text-muted">{room.description}</p>

        {room.amenities?.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-3 font-display text-lg font-semibold">Amenities</h2>
            <ul className="grid grid-cols-2 gap-2 text-sm text-muted">
              {room.amenities.map((a) => (
                <li key={a} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-brand-light" /> {a}
                </li>
              ))}
            </ul>
          </div>
        )}
        <RoomReviews roomTypeId={room.id} />
      </div>

      <div className="h-fit rounded-2xl border border-border bg-surface p-6 lg:sticky lg:top-6">
        <div className="mb-5">
          <span className="font-display text-2xl font-semibold text-brand-light">
            {formatTHB(room.basePrice)}
          </span>
          <span className="text-sm text-faint"> / night</span>
        </div>

        {user ? (
          <BookingPanel room={room} user={user} prefill={prefill} />
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted">Sign in to book this room.</p>
            <Link href={signInHref}>
              <Button className="w-full">Sign in to book</Button>
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

export default function RoomDetailPage() {
  return (
    <>
      <SiteNav />
      <Suspense fallback={<div className="p-16 text-dim">Loading…</div>}>
        <RoomDetailContent />
      </Suspense>
      <SiteFooter />
    </>
  );
}