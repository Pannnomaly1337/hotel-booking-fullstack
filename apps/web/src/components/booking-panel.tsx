"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTHB } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import type { RoomTypeWithAvailability } from "@/lib/hooks/use-rooms";
import { useCreateBooking } from "@/lib/hooks/use-bookings";
import { usePricingQuote } from "@/lib/hooks/use-pricing";
import { PricePreview } from "@/components/price-preview";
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

export function BookingColumn({
  room,
  prefill,
  signInHref,
}: {
  room: RoomTypeWithAvailability;
  prefill: { checkIn: string; checkOut: string; adults: string };
  signInHref: string;
}) {
  const { user } = useAuth();

  return (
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
  );
}
