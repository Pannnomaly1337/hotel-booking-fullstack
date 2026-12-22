import { PaymentsService } from "./payments.service";

function makeService() {
  const prisma = {
    payment: { findUnique: jest.fn(), update: jest.fn() },
    booking: { findUnique: jest.fn(), update: jest.fn() },
    $transaction: jest.fn().mockResolvedValue([]),
  };
  const config = { get: jest.fn().mockReturnValue("sk_test_dummy") };
  const mail = { send: jest.fn() };
  const service = new PaymentsService(
    prisma as never,
    config as never,
    mail as never,
  );
  return { service, prisma, mail };
}

function intent(overrides: Record<string, unknown> = {}) {
  return {
    id: "pi_test_1",
    metadata: { bookingId: "b1" },
    ...overrides,
  } as never;
}

// markPaid is private; call it directly for a focused idempotency unit test.
function markPaid(service: PaymentsService, i: unknown) {
  return (service as unknown as { markPaid: (i: unknown) => Promise<void> }).markPaid(i);
}

describe("PaymentsService.markPaid — idempotency + atomic confirm", () => {
  it("does nothing when the intent carries no bookingId", async () => {
    const { service, prisma } = makeService();
    await markPaid(service, intent({ metadata: {} }));
    expect(prisma.payment.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("does nothing when the payment row is missing", async () => {
    const { service, prisma } = makeService();
    prisma.payment.findUnique.mockResolvedValue(null);
    await markPaid(service, intent());
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("is idempotent: skips when payment is already paid (no double charge)", async () => {
    const { service, prisma } = makeService();
    prisma.payment.findUnique.mockResolvedValue({ status: "paid" });
    await markPaid(service, intent());
    expect(prisma.booking.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("skips confirming when the booking is no longer pending", async () => {
    const { service, prisma } = makeService();
    prisma.payment.findUnique.mockResolvedValue({ status: "pending", amount: 4212 });
    prisma.booking.findUnique.mockResolvedValue({ status: "confirmed" });
    await markPaid(service, intent());
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("confirms the booking atomically and sends the email on the happy path", async () => {
    const { service, prisma, mail } = makeService();
    prisma.payment.findUnique.mockResolvedValue({ status: "pending", amount: 4212 });
    prisma.booking.findUnique
      .mockResolvedValueOnce({ status: "pending" })
      .mockResolvedValueOnce({
        guestFirstName: "Pann",
        guestEmail: "pann@test.com",
        confirmationNumber: "HH-1",
        roomType: { name: "Deluxe" },
        checkIn: new Date(),
        checkOut: new Date(),
        nights: 2,
        totalAmount: "4212",
        currency: "THB",
      });
    await markPaid(service, intent());
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(mail.send).toHaveBeenCalledTimes(1);
  });
});
