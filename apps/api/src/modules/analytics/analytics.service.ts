import { BadRequestException, Injectable } from "@nestjs/common";
import { BookingStatus } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { AnalyticsQueryDto } from "./dto/analytics-query.dto";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 366;

const REALIZED: BookingStatus[] = ["confirmed", "checked_in", "checked_out"];

function startOfUTCDay(d: Date): Date {
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
}

function parseDate(s: string): Date {
  return new Date(`${s}T00:00:00.000Z`);
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function round(n: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(query: AnalyticsQueryDto) {
    const toExclusive = query.to
      ? parseDate(query.to)
      : new Date(startOfUTCDay(new Date()).getTime() + DAY_MS);
    const from = query.from
      ? parseDate(query.from)
      : new Date(toExclusive.getTime() - 30 * DAY_MS);

    if (!(from.getTime() < toExclusive.getTime())) {
      throw new BadRequestException("`from` must be before `to`");
    }
    const days = Math.round((toExclusive.getTime() - from.getTime()) / DAY_MS);
    if (days > MAX_RANGE_DAYS) {
      throw new BadRequestException(`Range cannot exceed ${MAX_RANGE_DAYS} days`);
    }

    const roomsAvailable = await this.prisma.room.count();
    const roomNightsAvailable = roomsAvailable * days;

    const bookings = await this.prisma.booking.findMany({
      where: {
        status: { in: REALIZED },
        checkIn: { lt: toExclusive },
        checkOut: { gt: from },
      },
      select: {
        roomTypeId: true,
        checkIn: true,
        checkOut: true,
        nights: true,
        roomSubtotal: true,
        roomType: { select: { name: true } },
      },
    });

    const daily = new Map<string, { roomNightsSold: number; revenue: number }>();
    for (let t = from.getTime(); t < toExclusive.getTime(); t += DAY_MS) {
      daily.set(dayKey(new Date(t)), { roomNightsSold: 0, revenue: 0 });
    }

    const byType = new Map<
      string,
      { name: string; roomNightsSold: number; revenue: number }
    >();

    let roomNightsSold = 0;
    let roomRevenue = 0;

    for (const b of bookings) {
      const perNight = Number(b.roomSubtotal) / b.nights;
      const start = Math.max(startOfUTCDay(b.checkIn).getTime(), from.getTime());
      const end = Math.min(
        startOfUTCDay(b.checkOut).getTime(),
        toExclusive.getTime(),
      );

      for (let t = start; t < end; t += DAY_MS) {
        roomNightsSold += 1;
        roomRevenue += perNight;

        const cell = daily.get(dayKey(new Date(t)));
        if (cell) {
          cell.roomNightsSold += 1;
          cell.revenue += perNight;
        }

        const tRow = byType.get(b.roomTypeId) ?? {
          name: b.roomType.name,
          roomNightsSold: 0,
          revenue: 0,
        };
        tRow.roomNightsSold += 1;
        tRow.revenue += perNight;
        byType.set(b.roomTypeId, tRow);
      }
    }

    const occupancyPct = roomNightsAvailable
      ? (roomNightsSold / roomNightsAvailable) * 100
      : 0;
    const adr = roomNightsSold ? roomRevenue / roomNightsSold : 0;
    const revpar = roomNightsAvailable ? roomRevenue / roomNightsAvailable : 0;

    return {
      range: { from: dayKey(from), to: dayKey(toExclusive), nights: days },
      totals: {
        roomsAvailable,
        roomNightsAvailable,
        roomNightsSold,
        occupancyPct: round(occupancyPct, 1),
        adr: round(adr, 2),
        revpar: round(revpar, 2),
        roomRevenue: round(roomRevenue, 2),
        bookings: bookings.length,
      },
      daily: [...daily.entries()].map(([date, v]) => ({
        date,
        roomNightsSold: v.roomNightsSold,
        occupancyPct: roomsAvailable
          ? round((v.roomNightsSold / roomsAvailable) * 100, 1)
          : 0,
        revenue: round(v.revenue, 2),
      })),
      byRoomType: [...byType.entries()]
        .map(([roomTypeId, v]) => ({
          roomTypeId,
          name: v.name,
          roomNightsSold: v.roomNightsSold,
          revenue: round(v.revenue, 2),
          adr: v.roomNightsSold ? round(v.revenue / v.roomNightsSold, 2) : 0,
        }))
        .sort((a, b) => b.revenue - a.revenue),
    };
  }
}
