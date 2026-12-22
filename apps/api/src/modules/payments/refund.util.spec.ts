import { refundPercentForCheckIn, previewRefund } from "./refund.util";

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}

describe("refundPercentForCheckIn", () => {
  it("refunds 100% at 7 or more days before check-in", () => {
    expect(refundPercentForCheckIn(daysFromNow(7))).toBe(100);
    expect(refundPercentForCheckIn(daysFromNow(30))).toBe(100);
  });

  it("refunds 50% between 3 and 6 days before check-in", () => {
    expect(refundPercentForCheckIn(daysFromNow(6))).toBe(50);
    expect(refundPercentForCheckIn(daysFromNow(3))).toBe(50);
  });

  it("refunds 0% within 2 days of check-in", () => {
    expect(refundPercentForCheckIn(daysFromNow(2))).toBe(0);
    expect(refundPercentForCheckIn(daysFromNow(0))).toBe(0);
  });

  it("refunds 0% for a check-in already in the past", () => {
    expect(refundPercentForCheckIn(daysFromNow(-1))).toBe(0);
  });
});

describe("previewRefund", () => {
  it("cancels with no refund when the booking was never charged (pending)", () => {
    expect(previewRefund("pending", 4212, daysFromNow(10))).toEqual({
      outcome: "cancelled",
      refundedAmount: 0,
      refundPercent: 0,
    });
  });

  it("fully refunds a paid booking cancelled 7+ days out", () => {
    expect(previewRefund("confirmed", 4212, daysFromNow(10))).toEqual({
      outcome: "refunded",
      refundedAmount: 4212,
      refundPercent: 100,
    });
  });

  it("partially refunds (50%) a paid booking cancelled 3-6 days out", () => {
    expect(previewRefund("confirmed", 4212, daysFromNow(5))).toEqual({
      outcome: "partially_refunded",
      refundedAmount: 2106,
      refundPercent: 50,
    });
  });

  it("forfeits a paid booking cancelled within 2 days", () => {
    expect(previewRefund("confirmed", 4212, daysFromNow(1))).toEqual({
      outcome: "forfeited",
      refundedAmount: 0,
      refundPercent: 0,
    });
  });

  it("rounds a partial refund to 2 decimal places", () => {
    expect(previewRefund("confirmed", 3333, daysFromNow(5)).refundedAmount).toBe(
      1666.5,
    );
  });
});
