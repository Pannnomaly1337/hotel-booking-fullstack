"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AxiosError } from "axios";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge, effectiveStatus } from "@/components/booking-status";
import { PaymentForm } from "@/components/payment-form";
import { formatTHB } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import {
  useBooking,
  useCancelBooking,
  useCreatePaymentIntent,
  useReconcileBooking,
  useResendConfirmation,
  type BookingWithRoomType,
  type CancelResult,
  type RefundPreview,
} from "@/lib/hooks/use-bookings";
import { StarRating } from "@/components/star-rating";
import {
  useBookingReview,
  useCreateReview,
  useUpdateReview,
  useDeleteReview,
  canEditReview,
  REVIEW_EDIT_WINDOW_DAYS,
} from "@/lib/hooks/use-reviews";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1.5 text-sm">
      <span className="text-dim">{label}</span>
      <span className="text-fg">{value}</span>
    </div>
  );
}

function errMsg(e: unknown, fallback: string) {
  const m = (e as AxiosError<{ message?: string }>)?.response?.data?.message;
  return Array.isArray(m) ? m[0] : (m ?? fallback);
}

function PaymentSection({
  booking,
  onPaid,
}: {
  booking: BookingWithRoomType;
  onPaid: () => void;
}) {
  const createPI = useCreatePaymentIntent();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const startPay = async () => {
    setErr(null);
    try {
      const r = await createPI.mutateAsync(booking.id);
      setClientSecret(r.clientSecret);
    } catch (e) {
      setErr(errMsg(e, "Couldn't start payment"));
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-brand/40 bg-brand/5 p-6">
      <p className="mb-3 text-sm text-muted">
        This booking is <span className="text-fg">held</span> pending payment
        {booking.expiresAt
          ? ` until ${new Date(booking.expiresAt).toLocaleString()}`
          : ""}
        .
      </p>
      {err && <p className="mb-3 text-sm text-danger">{err}</p>}
      {!clientSecret ? (
        <Button
          className="w-full"
          onClick={startPay}
          disabled={createPI.isPending}
        >
          {createPI.isPending ? "Starting…" : `Pay ${formatTHB(booking.totalAmount)}`}
        </Button>
      ) : (
        <PaymentForm clientSecret={clientSecret} onPaid={onPaid} />
      )}
    </div>
  );
}

function refundNote(r: NonNullable<CancelResult["refund"]>): string {
  switch (r.outcome) {
    case "refunded":
      return `Cancelled · ${formatTHB(r.refundedAmount)} refunded in full.`;
    case "partially_refunded":
      return `Cancelled · ${formatTHB(r.refundedAmount)} refunded (${r.refundPercent}%).`;
    case "forfeited":
      return "Cancelled · no refund (within the non-refundable window).";
    case "cancelled":
      return "Cancelled · your held payment was released.";
    default:
      return "Cancelled.";
  }
}

function cancelPolicyNote(r?: RefundPreview | null): string {
  if (!r) {
    return "Refund policy: 100% if cancelled 7+ days before check-in · 50% within 3–6 days · no refund within 2 days.";
  }
  switch (r.outcome) {
    case "refunded":
      return `You're 7+ days before check-in — cancel now for a full refund of ${formatTHB(r.refundedAmount)}.`;
    case "partially_refunded":
      return `You're within 3–6 days of check-in — cancel now for a ${formatTHB(r.refundedAmount)} refund (${r.refundPercent}%).`;
    case "forfeited":
      return "You're within 2 days of check-in — cancelling now is non-refundable.";
    case "cancelled":
      return "This booking isn't paid yet — cancelling just releases the hold, no charge.";
    default:
      return "Refund policy: 100% if cancelled 7+ days before check-in · 50% within 3–6 days · no refund within 2 days.";
  }
}

function CancelBlock({
  id,
  refundPreview,
  onCancelled,
}: {
  id: string;
  refundPreview?: RefundPreview | null;
  onCancelled: (refund: CancelResult["refund"]) => void;
}) {
  const cancel = useCancelBooking();
  const [confirm, setConfirm] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const closeConfirm = () => {
    setConfirm(false);
    setAgreed(false);
  };

  const doCancel = async () => {
    setErr(null);
    try {
      const res = await cancel.mutateAsync(id);
      onCancelled(res.refund);
    } catch (e) {
      setErr(errMsg(e, "Could not cancel"));
      closeConfirm();
    }
  };

  return (
    <div className="mt-6">
      {err && <p className="mb-2 text-sm text-danger">{err}</p>}
      {!confirm ? (
        <Button variant="ghost" onClick={() => setConfirm(true)}>
          Cancel booking
        </Button>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-faint">{cancelPolicyNote(refundPreview)}</p>
          <label className="flex items-start gap-3 text-xs text-dim">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
            />
            <span>I understand the refund terms above and want to cancel.</span>
          </label>
          <div className="flex items-center gap-3">
            <Button
              variant="danger"
              size="sm"
              onClick={doCancel}
              disabled={cancel.isPending || !agreed}
            >
              {cancel.isPending ? "Cancelling…" : "Yes, cancel"}
            </Button>
            <Button variant="ghost" size="sm" onClick={closeConfirm}>
              Keep it
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ResendConfirmation({ bookingId }: { bookingId: string }) {
  const resend = useResendConfirmation();
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const onClick = async () => {
    setErr(null);
    try {
      await resend.mutateAsync(bookingId);
      setSent(true);
    } catch (e) {
      setErr(errMsg(e, "Could not resend the confirmation email"));
    }
  };

  return (
    <div className="mt-4">
      {sent ? (
        <p className="text-sm text-success">Confirmation email sent.</p>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          onClick={onClick}
          disabled={resend.isPending}
        >
          {resend.isPending ? "Sending…" : "Resend confirmation email"}
        </Button>
      )}
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
    </div>
  );
}

function ReviewSection({ bookingId }: { bookingId: string }) {
  const { data: review } = useBookingReview(bookingId);
  const create = useCreateReview();
  const update = useUpdateReview();
  const del = useDeleteReview();
  const existing = review && !review.deletedAt ? review : null;

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [justDeleted, setJustDeleted] = useState(false);
  const wasDeleted = justDeleted || !!review?.deletedAt;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const startEdit = () => {
    if (!existing) return;
    setRating(existing.rating);
    setComment(existing.comment ?? "");
    setErr(null);
    setEditing(true);
  };

  const submit = async () => {
    setErr(null);
    try {
      if (existing) {
        await update.mutateAsync({
          id: existing.id,
          input: { rating, comment: comment || undefined },
        });
        setEditing(false);
      } else {
        await create.mutateAsync({
          bookingId,
          rating,
          comment: comment || undefined,
        });
        setRating(5);
        setComment("");
      }
    } catch (e) {
      setErr(errMsg(e, "Could not save your review"));
    }
  };

  const remove = async () => {
    if (!existing) return;
    setErr(null);
    try {
      await del.mutateAsync(existing.id);
      setConfirmDelete(false);
      setJustDeleted(true);
    } catch (e) {
      setErr(errMsg(e, "Could not delete your review"));
      setConfirmDelete(false);
    }
  };

  const busy = create.isPending || update.isPending;

  return (
    <div className="mt-6 rounded-2xl border border-border bg-surface p-6">
      <h3 className="font-display text-lg font-semibold">Your review</h3>
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}

      {wasDeleted ? (
        <p className="mt-3 text-sm text-muted">Your review has been deleted.</p>
      ) : !existing || editing ? (
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-3">
            <StarRating value={rating} onChange={setRating} size="xl" />
            <span className="text-sm text-dim">{rating}/5</span>
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us about your stay (optional)"
            rows={3}
            maxLength={2000}
            className="w-full rounded-lg border border-border-2 bg-ink px-4 py-3 text-sm text-fg"
          />
          <div className="flex items-center gap-3">
            <Button onClick={submit} disabled={busy}>
              {busy ? "Saving…" : existing ? "Save changes" : "Submit review"}
            </Button>
            {existing && editing && (
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-3">
            <StarRating value={existing.rating} readOnly size="lg" />
            <span className="text-sm text-dim">{existing.rating}/5</span>
          </div>
          {existing.comment && <p className="text-sm text-fg">{existing.comment}</p>}
          <p className="text-xs text-dim">
            Reviewed {new Date(existing.createdAt).toLocaleDateString()}
          </p>
          {!confirmDelete ? (
            <div className="flex items-center gap-3">
              {canEditReview(existing.createdAt) && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="border-brand/60 text-brand"
                  onClick={startEdit}
                >
                  Edit
                </Button>
              )}
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted">Delete this review?</span>
              <Button
                variant="danger"
                size="sm"
                onClick={remove}
                disabled={del.isPending}
              >
                {del.isPending ? "Deleting…" : "Yes, delete"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Keep
              </Button>
            </div>
          )}
          {!canEditReview(existing.createdAt) && (
            <p className="text-xs text-faint">
              The {REVIEW_EDIT_WINDOW_DAYS}-day edit window has passed.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, authLoading } = useAuth();
  const { data: b, isLoading, isError } = useBooking(id);
  const { mutate: reconcile } = useReconcileBooking();
  const [justPaid, setJustPaid] = useState(false);
  const [cancelInfo, setCancelInfo] = useState<CancelResult["refund"]>(undefined);

  useEffect(() => {
    if (b && effectiveStatus(b.status, b.expiresAt) === "pending") {
      reconcile(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b?.id]);

  useEffect(() => {
    if (!justPaid || b?.status === "confirmed") return;
    const iv = setInterval(() => reconcile(id), 2500);
    const stop = setTimeout(() => clearInterval(iv), 20000);
    return () => {
      clearInterval(iv);
      clearTimeout(stop);
    };
  }, [justPaid, b?.status, reconcile, id]);

  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-2xl px-6 py-12">
        {!authLoading && !user && (
          <div>
            <p className="text-muted">Please sign in to view this booking.</p>
            <Link
              href={`/login?next=/bookings/${id}`}
              className="mt-3 inline-block text-brand"
            >
              Sign in →
            </Link>
          </div>
        )}

        {user && isLoading && <p className="text-dim">Loading booking…</p>}

        {user && isError && (
          <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
            Couldn&apos;t load this booking (not found or not yours).
          </p>
        )}

        {user && b && (
          <>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm text-dim">Booking confirmation</p>
                <h1 className="font-display text-2xl font-semibold">
                  {b.confirmationNumber}
                </h1>
              </div>
              <BookingStatusBadge status={b.status} expiresAt={b.expiresAt} />
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="font-display text-lg font-semibold">
                {b.roomType?.name ?? "Room"}
              </h2>
              <div className="mt-3 border-b border-border pb-3">
                <Row label="Check-in" value={b.checkIn.slice(0, 10)} />
                <Row label="Check-out" value={b.checkOut.slice(0, 10)} />
                <Row label="Nights" value={String(b.nights)} />
                <Row
                  label="Guests"
                  value={`${b.adults} adult${b.adults > 1 ? "s" : ""}${
                    b.children ? `, ${b.children} children` : ""
                  }`}
                />
              </div>
              <div className="pt-3">
                <Row label="Room subtotal" value={formatTHB(b.roomSubtotal)} />
                <Row label="Tax (7%)" value={formatTHB(b.taxAmount)} />
                <Row label="Service (10%)" value={formatTHB(b.serviceCharge)} />
                <div className="mt-2 flex justify-between border-t border-border pt-3">
                  <span className="font-semibold">Total</span>
                  <span className="font-display text-xl font-semibold text-brand-light">
                    {formatTHB(b.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            {effectiveStatus(b.status, b.expiresAt) === "pending" &&
              (justPaid ? (
                <div className="mt-6 rounded-2xl border border-brand/40 bg-brand/5 p-6 text-sm text-muted">
                  Confirming your payment… (waiting for Stripe)
                </div>
              ) : (
                <PaymentSection booking={b} onPaid={() => setJustPaid(true)} />
              ))}

            {b.status === "confirmed" && (
              <div className="mt-6 rounded-2xl border border-success/40 bg-success/5 p-6 text-sm text-fg">
                ✓ Payment received — your stay is confirmed. See you soon!
              </div>
            )}

            {(b.status === "confirmed" ||
              b.status === "checked_in" ||
              b.status === "checked_out") && (
              <ResendConfirmation bookingId={b.id} />
            )}

            {b.status === "checked_out" && <ReviewSection bookingId={b.id} />}

            {b.status === "cancelled" && cancelInfo && (
              <div className="mt-6 rounded-2xl border border-border bg-surface p-6 text-sm text-fg">
                {refundNote(cancelInfo)}
              </div>
            )}

            {(effectiveStatus(b.status, b.expiresAt) === "pending" ||
              b.status === "confirmed") && (
              <CancelBlock
                id={b.id}
                refundPreview={b.cancellationRefund}
                onCancelled={setCancelInfo}
              />
            )}

            <Link href="/bookings" className="mt-6 inline-block text-sm text-brand">
              ← All my bookings
            </Link>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
