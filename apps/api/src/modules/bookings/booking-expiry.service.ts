import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import type { AuditActor } from "../audit/audit.types";

const SYSTEM_ACTOR: AuditActor = {
  id: null,
  email: null,
  role: "system",
  ip: null,
};

@Injectable()
export class BookingExpiryService {
  private readonly logger = new Logger(BookingExpiryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async sweepExpired(): Promise<number> {
    const now = new Date();
    const stale = await this.prisma.booking.findMany({
      where: { status: "pending", expiresAt: { not: null, lt: now } },
      select: { id: true },
    });
    if (stale.length === 0) return 0;

    let expired = 0;
    for (const { id } of stale) {
      const res = await this.prisma.booking.updateMany({
        where: { id, status: "pending" },
        data: { status: "expired" },
      });
      if (res.count > 0) {
        expired++;
        this.audit.record({
          actor: SYSTEM_ACTOR,
          action: "expired",
          entity: "booking",
          entityId: id,
          before: { status: "pending" },
          after: { status: "expired" },
        });
      }
    }

    if (expired > 0)
      this.logger.log(`Swept ${expired} expired pending booking(s)`);
    return expired;
  }
}
