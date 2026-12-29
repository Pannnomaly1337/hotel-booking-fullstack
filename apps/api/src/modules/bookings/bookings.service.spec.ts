import { BadRequestException, ConflictException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { BookingsService } from "./bookings.service";

function makeService() {
  const prisma = {
    roomType: { findUnique: jest.fn() },
    booking: { create: jest.fn() },
  };
  const rooms = { availableRoomCount: jest.fn() };
  // withLock just runs the critical section immediately (serialization is
  // the real lock's job — tested at integration level, not here).
  const lock = {
    withLock: jest.fn((_key: string, fn: () => unknown) => fn()),
  };
  const payments = {};
  const pricing = { quoteStay: jest.fn() };
  const audit = { record: jest.fn() };
  const mail = { send: jest.fn() };
  const service = new BookingsService(
    prisma as never,
    rooms as never,
    lock as never,
    payments as never,
    pricing as never,
    audit as never,
    mail as never,
  );
  return { service, prisma, rooms, lock, pricing };
}

const iso = (daysFromNow: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
};

type Svc = BookingsService;
const validateAndPrice = (s: Svc, dto: unknown) =>
  (s as unknown as { validateAndPrice: (d: unknown) => Promise<Record<string, Prisma.Decimal>> }).validateAndPrice(dto);
const reserveInLock = (s: Svc, rt: string, ci: Date, co: Date, data: unknown) =>
  (s as unknown as {
    reserveInLock: (rt: string, ci: Date, co: Date, data: unknown) => Promise<unknown>;
  }).reserveInLock(rt, ci, co, data);

const baseDto = (over: Record<string, unknown> = {}) => ({
  roomTypeId: "rt1",
  checkIn: iso(10),
  checkOut: iso(12),
  adults: 2,
  children: 0,
  ...over,
});

describe("BookingsService.validateAndPrice — input guards", () => {
  it("rejects when checkOut is not after checkIn", async () => {
    const { service } = makeService();
    await expect(
      validateAndPrice(service, baseDto({ checkIn: iso(10), checkOut: iso(10) })),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects a checkIn in the past", async () => {
    const { service } = makeService();
    await expect(
      validateAndPrice(service, baseDto({ checkIn: iso(-5), checkOut: iso(-3) })),
    ).rejects.toThrow(BadRequestException);
  });

  it("rejects when guest count exceeds room capacity", async () => {
    const { service, prisma } = makeService();
    prisma.roomType.findUnique.mockResolvedValue({
      id: "rt1",
      maxAdults: 2,
      maxChildren: 2,
    });
    await expect(
      validateAndPrice(service, baseDto({ adults: 5 })),
    ).rejects.toThrow(BadRequestException);
  });
});

describe("BookingsService.validateAndPrice — frozen price composition", () => {
  it("adds 7% tax + 10% service to the room subtotal", async () => {
    const { service, prisma, pricing } = makeService();
    prisma.roomType.findUnique.mockResolvedValue({
      id: "rt1",
      maxAdults: 2,
      maxChildren: 2,
    });
    pricing.quoteStay.mockResolvedValue({
      roomSubtotal: new Prisma.Decimal(1000),
    });

    const priced = await validateAndPrice(service, baseDto());

    expect(priced.taxAmount.toString()).toBe("70");
    expect(priced.serviceCharge.toString()).toBe("100");
    expect(priced.totalAmount.toString()).toBe("1170");
  });
});

describe("BookingsService.reserveInLock — overbooking guard", () => {
  it("rejects and does not create when no rooms are available", async () => {
    const { service, rooms, prisma } = makeService();
    rooms.availableRoomCount.mockResolvedValue(0);

    await expect(
      reserveInLock(service, "rt1", new Date(), new Date(), {}),
    ).rejects.toThrow(ConflictException);
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it("creates the booking when at least one room is available", async () => {
    const { service, rooms, prisma } = makeService();
    rooms.availableRoomCount.mockResolvedValue(1);
    prisma.booking.create.mockResolvedValue({ id: "bk1" });

    const result = await reserveInLock(service, "rt1", new Date(), new Date(), {
      confirmationNumber: "HH-X",
    });

    expect(prisma.booking.create).toHaveBeenCalledWith({
      data: { confirmationNumber: "HH-X" },
    });
    expect(result).toEqual({ id: "bk1" });
  });
});

describe("BookingsService.create — refund-policy consent", () => {
  const actor = { kind: "user", id: "u1" } as never;
  const booker = { id: "u1" } as never;

  it("rejects an online booking that did not accept the policy", async () => {
    const { service } = makeService();
    await expect(
      service.create(baseDto() as never, booker, actor),
    ).rejects.toThrow(BadRequestException);
  });

  it("stamps the policy version and acceptance time when accepted", async () => {
    const { service, prisma, rooms, pricing } = makeService();
    prisma.roomType.findUnique.mockResolvedValue({
      id: "rt1",
      maxAdults: 2,
      maxChildren: 2,
    });
    pricing.quoteStay.mockResolvedValue({
      roomSubtotal: new Prisma.Decimal(1000),
    });
    rooms.availableRoomCount.mockResolvedValue(1);
    prisma.booking.create.mockResolvedValue({ id: "bk1" });

    await service.create(
      baseDto({
        policyAccepted: true,
        guestFirstName: "Ann",
        guestLastName: "Lee",
        guestEmail: "ann@example.com",
        guestPhone: "0900000000",
      }) as never,
      booker,
      actor,
    );

    const data = prisma.booking.create.mock.calls[0][0].data;
    expect(data.policyVersion).toBe("refund-v1");
    expect(data.policyAcceptedAt).toBeInstanceOf(Date);
  });
});