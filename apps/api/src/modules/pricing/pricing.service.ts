import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { Prisma, PricingRule, PricingRuleType, BookingStatus } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { CreatePricingRuleDto } from "./dto/create-pricing-rule.dto";
import { UpdatePricingRuleDto } from "./dto/update-pricing-rule.dto";
import { AuditService } from "../audit/audit.service";
import type { AuditActor } from "../audit/audit.types";
import { SettingsService } from "../settings/settings.service";

const ONE = new Prisma.Decimal(1);
const HUNDRED = new Prisma.Decimal(100);

const OCCUPYING: BookingStatus[] = [
  BookingStatus.pending,
  BookingStatus.confirmed,
  BookingStatus.checked_in,
];

const PER_NIGHT: PricingRuleType[] = [
  PricingRuleType.date_range,
  PricingRuleType.day_of_week,
  PricingRuleType.occupancy,
];

export interface NightPrice {
  date: string; // YYYY-MM-DD
  baseRate: Prisma.Decimal;
  finalRate: Prisma.Decimal;
  occupancyPct: number;
  appliedRuleIds: string[];
  clamped: "floor" | "ceiling" | null;
}

export interface PricingQuote {
  roomTypeId: string;
  nights: number;
  basePrice: Prisma.Decimal;
  flatSubtotal: Prisma.Decimal;
  roomSubtotal: Prisma.Decimal;
  perNight: NightPrice[];
  appliedRules: { id: string; name: string; type: PricingRuleType; adjustmentPct: Prisma.Decimal }[];
  currency: string;
}

@Injectable()
export class PricingService {
  private readonly logger = new Logger(PricingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly settings: SettingsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async deactivateExpiredDateRangeRules() {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const result = await this.prisma.pricingRule.updateMany({
      where: {
        type: PricingRuleType.date_range,
        active: true,
        endDate: { lt: today },
      },
      data: { active: false },
    });
    if (result.count > 0) {
      this.logger.log(
        `Deactivated ${result.count} expired date_range pricing rule(s)`,
      );
    }
  }

  async quoteStay(params: {
    roomTypeId: string;
    checkIn: Date;
    checkOut: Date;
    bookingDate?: Date;
  }): Promise<PricingQuote> {
    const { roomTypeId, checkIn, checkOut } = params;
    const bookingDate = params.bookingDate ?? new Date();

    const roomType = await this.prisma.roomType.findUnique({ where: { id: roomTypeId } });
    if (!roomType) throw new NotFoundException("Room type not found");

    const basePrice = roomType.basePrice;
    const baseCost = roomType.baseCost;
    const maxPct = await this.settings.getNumber("pricing.max_increase_pct", 100);
    const ceiling = basePrice.mul(ONE.add(new Prisma.Decimal(maxPct).div(HUNDRED)));

    const nights = this.eachNight(checkIn, checkOut);
    const nightCount = nights.length;
    const leadDays = Math.max(
      0,
      Math.floor((this.dateOnly(checkIn).getTime() - this.dateOnly(bookingDate).getTime()) / 86_400_000),
    );

    const rules = await this.prisma.pricingRule.findMany({
      where: { active: true, OR: [{ roomTypeId }, { roomTypeId: null }] },
      orderBy: { priority: "desc" },
    });

    const hasOccupancyRule = rules.some((r) => r.type === PricingRuleType.occupancy);
    const occByNight = hasOccupancyRule
      ? await this.occupancyByNight(roomTypeId, nights)
      : new Map<string, number>();

    const bookingRules = rules.filter(
      (r) => !PER_NIGHT.includes(r.type) && this.matchesBooking(r, nightCount, leadDays),
    );

    const appliedRuleIds = new Set<string>();
    const perNight: NightPrice[] = [];
    let roomSubtotal = new Prisma.Decimal(0);

    for (const night of nights) {
      const key = this.key(night);
      const occ = occByNight.get(key) ?? 0;
      const matched = rules.filter(
        (r) => PER_NIGHT.includes(r.type) && this.matchesNight(r, night, occ),
      );
      matched.push(...bookingRules);

      const winners = new Map<PricingRuleType, PricingRule>();
      for (const r of matched) if (!winners.has(r.type)) winners.set(r.type, r);
      let factor = ONE;
      for (const r of winners.values()) {
        factor = factor.mul(ONE.add(r.adjustmentPct.div(HUNDRED)));
        appliedRuleIds.add(r.id);
      }
      let rate = basePrice.mul(factor);
      let clamped: "floor" | "ceiling" | null = null;
      if (rate.gt(ceiling)) {
        rate = ceiling;
        clamped = "ceiling";
      }
      if (baseCost && rate.lt(baseCost)) {
        rate = baseCost;
        clamped = "floor";
      }
      rate = rate.toDecimalPlaces(2);

      roomSubtotal = roomSubtotal.add(rate);
      perNight.push({
        date: key,
        baseRate: basePrice,
        finalRate: rate,
        occupancyPct: Math.round(occ),
        appliedRuleIds: [...winners.values()].map((r) => r.id),
        clamped,
      });
    }

    const appliedRules = rules
      .filter((r) => appliedRuleIds.has(r.id))
      .map((r) => ({ id: r.id, name: r.name, type: r.type, adjustmentPct: r.adjustmentPct }));

    return {
      roomTypeId,
      nights: nightCount,
      basePrice,
      flatSubtotal: basePrice.mul(nightCount).toDecimalPlaces(2),
      roomSubtotal: roomSubtotal.toDecimalPlaces(2),
      perNight,
      appliedRules,
      currency: "THB",
    };
  }

  async createRule(dto: CreatePricingRuleDto, actor?: AuditActor): Promise<PricingRule> {
    this.assertLeadTimeBounds(dto);
    await this.assertRoomTypeExists(dto.roomTypeId);
    const rule = await this.prisma.pricingRule.create({ data: this.buildCreateData(dto) });
    this.audit.record({
      actor,
      action: "created",
      entity: "pricing_rule",
      entityId: rule.id,
      after: rule,
    });
    return rule;
  }

  async listRules(): Promise<PricingRule[]> {
    return this.prisma.pricingRule.findMany({
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    });
  }

  async getRule(id: string): Promise<PricingRule> {
    const rule = await this.prisma.pricingRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException("Pricing rule not found");
    return rule;
  }

  async updateRule(
    id: string,
    dto: UpdatePricingRuleDto,
    actor?: AuditActor,
  ): Promise<PricingRule> {
    const before = await this.getRule(id);
    if (dto.roomTypeId !== undefined) await this.assertRoomTypeExists(dto.roomTypeId);
    const after = await this.prisma.pricingRule.update({
      where: { id },
      data: this.buildUpdateData(dto),
    });
    this.audit.record({
      actor,
      action: "updated",
      entity: "pricing_rule",
      entityId: id,
      before,
      after,
    });
    return after;
  }

  async deleteRule(id: string, actor?: AuditActor): Promise<{ id: string }> {
    const before = await this.getRule(id);
    await this.prisma.pricingRule.delete({ where: { id } });
    this.audit.record({
      actor,
      action: "deleted",
      entity: "pricing_rule",
      entityId: id,
      before,
    });
    return { id };
  }

  private assertLeadTimeBounds(dto: CreatePricingRuleDto): void {
    if (
      dto.type === PricingRuleType.lead_time &&
      dto.minLeadDays == null &&
      dto.maxLeadDays == null
    ) {
      throw new BadRequestException("lead_time rule requires minLeadDays or maxLeadDays");
    }
  }

  private async assertRoomTypeExists(roomTypeId?: string): Promise<void> {
    if (!roomTypeId) return;
    const rt = await this.prisma.roomType.findUnique({
      where: { id: roomTypeId },
      select: { id: true },
    });
    if (!rt) throw new BadRequestException("roomTypeId does not exist");
  }

  private buildCreateData(dto: CreatePricingRuleDto): Prisma.PricingRuleUncheckedCreateInput {
    const data: Prisma.PricingRuleUncheckedCreateInput = {
      name: dto.name,
      type: dto.type,
      adjustmentPct: new Prisma.Decimal(dto.adjustmentPct),
      priority: dto.priority ?? 0,
      active: dto.active ?? true,
      roomTypeId: dto.roomTypeId ?? null,
    };
    switch (dto.type) {
      case PricingRuleType.date_range:
        data.startDate = new Date(dto.startDate!);
        data.endDate = new Date(dto.endDate!);
        break;
      case PricingRuleType.day_of_week:
        data.daysOfWeek = dto.daysOfWeek!;
        break;
      case PricingRuleType.length_of_stay:
        data.minNights = dto.minNights!;
        break;
      case PricingRuleType.occupancy:
        data.minOccupancy = new Prisma.Decimal(dto.minOccupancy!);
        break;
      case PricingRuleType.lead_time:
        data.minLeadDays = dto.minLeadDays ?? null;
        data.maxLeadDays = dto.maxLeadDays ?? null;
        break;
    }
    return data;
  }

  private buildUpdateData(dto: UpdatePricingRuleDto): Prisma.PricingRuleUncheckedUpdateInput {
    const data: Prisma.PricingRuleUncheckedUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.adjustmentPct !== undefined) data.adjustmentPct = new Prisma.Decimal(dto.adjustmentPct);
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.active !== undefined) data.active = dto.active;
    if (dto.roomTypeId !== undefined) data.roomTypeId = dto.roomTypeId;
    if (dto.startDate !== undefined) data.startDate = new Date(dto.startDate);
    if (dto.endDate !== undefined) data.endDate = new Date(dto.endDate);
    if (dto.daysOfWeek !== undefined) data.daysOfWeek = dto.daysOfWeek;
    if (dto.minNights !== undefined) data.minNights = dto.minNights;
    if (dto.minLeadDays !== undefined) data.minLeadDays = dto.minLeadDays;
    if (dto.maxLeadDays !== undefined) data.maxLeadDays = dto.maxLeadDays;
    if (dto.minOccupancy !== undefined) data.minOccupancy = new Prisma.Decimal(dto.minOccupancy);
    return data;
  }

  private eachNight(checkIn: Date, checkOut: Date): Date[] {
    const out: Date[] = [];
    const d = this.dateOnly(checkIn);
    const end = this.dateOnly(checkOut);
    while (d < end) {
      out.push(new Date(d));
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return out;
  }

  private dateOnly(d: Date): Date {
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }

  private key(d: Date): string {
    return d.toISOString().slice(0, 10);
  }

  private async occupancyByNight(roomTypeId: string, nights: Date[]): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    if (nights.length === 0) return map;

    const totalRooms = await this.prisma.room.count({ where: { roomTypeId } });
    if (totalRooms === 0) {
      for (const n of nights) map.set(this.key(n), 0);
      return map;
    }

    const stayStart = nights[0];
    const stayEnd = new Date(nights[nights.length - 1]);
    stayEnd.setUTCDate(stayEnd.getUTCDate() + 1);

    const bookings = await this.prisma.booking.findMany({
      where: {
        roomTypeId,
        status: { in: OCCUPYING },
        checkIn: { lt: stayEnd },
        checkOut: { gt: stayStart },
      },
      select: { checkIn: true, checkOut: true },
    });

    for (const n of nights) {
      const next = new Date(n);
      next.setUTCDate(n.getUTCDate() + 1);
      let count = 0;
      for (const b of bookings) {
        if (b.checkIn < next && b.checkOut > n) count++;
      }
      map.set(this.key(n), Math.min(100, (count / totalRooms) * 100));
    }
    return map;
  }

  private matchesNight(rule: PricingRule, night: Date, occupancyPct: number): boolean {
    switch (rule.type) {
      case PricingRuleType.date_range:
        if (!rule.startDate || !rule.endDate) return false;
        return night >= this.dateOnly(rule.startDate) && night <= this.dateOnly(rule.endDate);
      case PricingRuleType.day_of_week:
        return rule.daysOfWeek.includes(night.getUTCDay());
      case PricingRuleType.occupancy:
        return rule.minOccupancy != null && occupancyPct >= Number(rule.minOccupancy);
      default:
        return false;
    }
  }

  private matchesBooking(rule: PricingRule, nights: number, leadDays: number): boolean {
    switch (rule.type) {
      case PricingRuleType.length_of_stay:
        return rule.minNights != null && nights >= rule.minNights;
      case PricingRuleType.lead_time:
        return (
          (rule.minLeadDays == null || leadDays >= rule.minLeadDays) &&
          (rule.maxLeadDays == null || leadDays <= rule.maxLeadDays)
        );
      default:
        return false;
    }
  }
}
