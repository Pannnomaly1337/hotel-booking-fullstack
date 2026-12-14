import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { BookingStatus } from "@repo/types";

const tone: Record<BookingStatus, BadgeProps["tone"]> = {
  pending: "brand",
  confirmed: "success",
  checked_in: "success",
  checked_out: "muted",
  cancelled: "danger",
  no_show: "danger",
  expired: "muted",
};

export function effectiveStatus(
  status: BookingStatus,
  expiresAt?: string | null,
): BookingStatus {
  if (status === "pending" && expiresAt && new Date(expiresAt) < new Date())
    return "expired";
  return status;
}

export function BookingStatusBadge({
  status,
  expiresAt,
}: {
  status: BookingStatus;
  expiresAt?: string | null;
}) {
  const s = effectiveStatus(status, expiresAt);
  return <Badge tone={tone[s]}>{s}</Badge>;
}
