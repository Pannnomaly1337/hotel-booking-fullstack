import { Prisma, PricingRule, PricingRuleType } from "@prisma/client";
import { PricingService } from "./pricing.service";

function makeService(rules: PricingRule[]) {
  const prisma = {
    roomType: {
      findUnique: jest.fn().mockResolvedValue({
        basePrice: new Prisma.Decimal(1000),
        baseCost: new Prisma.Decimal(500),
      }),
    },
    pricingRule: { findMany: jest.fn().mockResolvedValue(rules) },
    room: { count: jest.fn() },
    booking: { findMany: jest.fn() },
  };
  const audit = { record: jest.fn() };
  // maxPct = 100  ->  ceiling = basePrice * 2 = 2000 ; floor (baseCost) = 500
  const settings = { getNumber: jest.fn().mockResolvedValue(100) };
  const service = new PricingService(
    prisma as never,
    audit as never,
    settings as never,
  );
  return { service };
}

// A rule that matches every night (day_of_week = all 7 days) — date-independent.
function dailyRule(over: Partial<PricingRule> = {}): PricingRule {
  return {
    id: "r1",
    name: "rule",
    type: PricingRuleType.day_of_week,
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    adjustmentPct: new Prisma.Decimal(20),
    priority: 0,
    active: true,
    roomTypeId: null,
    startDate: null,
    endDate: null,
    minNights: null,
    minOccupancy: null,
    minLeadDays: null,
    maxLeadDays: null,
    ...over,
  } as unknown as PricingRule;
}

// A booking-level rule that always matches (length_of_stay >= 1 night).
function stayRule(over: Partial<PricingRule> = {}): PricingRule {
  return dailyRule({
    id: "r2",
    type: PricingRuleType.length_of_stay,
    minNights: 1,
    daysOfWeek: [],
    ...over,
  });
}

const checkIn = new Date("2027-06-10T00:00:00Z");
const checkOut = new Date("2027-06-12T00:00:00Z"); // 2 nights (10th, 11th)
const quote = (s: PricingService) =>
  s.quoteStay({ roomTypeId: "rt1", checkIn, checkOut });

describe("PricingService.quoteStay — pricing engine", () => {
  it("returns base price per night when no rules apply", async () => {
    const { service } = makeService([]);
    const q = await quote(service);
    expect(q.roomSubtotal.toString()).toBe("2000"); // 1000 * 2
    expect(q.flatSubtotal.toString()).toBe("2000");
    expect(q.appliedRules).toHaveLength(0);
  });

  it("applies a single per-night rule (+20%)", async () => {
    const { service } = makeService([dailyRule({ adjustmentPct: new Prisma.Decimal(20) })]);
    const q = await quote(service);
    expect(q.roomSubtotal.toString()).toBe("2400"); // 1000 * 1.2 * 2
    expect(q.appliedRules).toHaveLength(1);
  });

  it("stacks rules of different types multiplicatively (+20% * +10%)", async () => {
    const { service } = makeService([
      dailyRule({ id: "r1", adjustmentPct: new Prisma.Decimal(20) }),
      stayRule({ id: "r2", adjustmentPct: new Prisma.Decimal(10) }),
    ]);
    const q = await quote(service);
    expect(q.roomSubtotal.toString()).toBe("2640"); // 1000 * 1.2 * 1.1 * 2
    expect(q.appliedRules).toHaveLength(2);
  });

  it("within one type, only the highest-priority rule wins", async () => {
    const { service } = makeService([
      dailyRule({ id: "high", priority: 10, adjustmentPct: new Prisma.Decimal(50) }),
      dailyRule({ id: "low", priority: 0, adjustmentPct: new Prisma.Decimal(10) }),
    ]);
    const q = await quote(service);
    expect(q.roomSubtotal.toString()).toBe("3000"); // 1000 * 1.5 * 2 (only +50%)
    expect(q.appliedRules).toHaveLength(1);
    expect(q.appliedRules[0].id).toBe("high");
  });

  it("clamps the nightly rate to the ceiling", async () => {
    const { service } = makeService([dailyRule({ adjustmentPct: new Prisma.Decimal(200) })]);
    const q = await quote(service);
    // 1000 * 3 = 3000 > ceiling 2000 -> clamped to 2000/night
    expect(q.roomSubtotal.toString()).toBe("4000");
    expect(q.perNight[0].clamped).toBe("ceiling");
  });

  it("clamps the nightly rate to the baseCost floor", async () => {
    const { service } = makeService([dailyRule({ adjustmentPct: new Prisma.Decimal(-90) })]);
    const q = await quote(service);
    // 1000 * 0.1 = 100 < floor 500 -> clamped to 500/night
    expect(q.roomSubtotal.toString()).toBe("1000");
    expect(q.perNight[0].clamped).toBe("floor");
  });
});
