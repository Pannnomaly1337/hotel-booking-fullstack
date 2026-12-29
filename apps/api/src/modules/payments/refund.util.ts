export const REFUND_POLICY_VERSION = "refund-v1";

const REFUND_TIERS = [
  { minDaysBefore: 7, percent: 100 },
  { minDaysBefore: 3, percent: 50 },
  { minDaysBefore: 0, percent: 0 },
] as const;

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function refundPercentForCheckIn(checkIn: Date): number {
  const days = Math.round(
    (startOfDay(checkIn).getTime() - startOfDay(new Date()).getTime()) /
      86_400_000,
  );
  for (const tier of REFUND_TIERS) {
    if (days >= tier.minDaysBefore) return tier.percent;
  }
  return 0;
}

export function previewRefund(
  status: string,
  totalAmount: number,
  checkIn: Date,
): RefundResult {
  if (status === "pending") {
    return { outcome: "cancelled", refundedAmount: 0, refundPercent: 0 };
  }
  const percent = refundPercentForCheckIn(checkIn);
  if (percent <= 0) {
    return { outcome: "forfeited", refundedAmount: 0, refundPercent: 0 };
  }
  return {
    outcome: percent >= 100 ? "refunded" : "partially_refunded",
    refundedAmount: Math.round(totalAmount * percent) / 100,
    refundPercent: percent,
  };
}

export type RefundOutcome =
  | "refunded"
  | "partially_refunded"
  | "forfeited"
  | "cancelled"
  | "none";

export interface RefundResult {
  outcome: RefundOutcome;
  refundedAmount: number;
  refundPercent: number;
}
