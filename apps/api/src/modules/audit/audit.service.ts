import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditEntry } from "./audit.types";

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  record(entry: AuditEntry): void {
    void this.write(entry).catch((e) =>
      this.logger.warn(
        `audit failed (${entry.action} ${entry.entity}): ${e?.message ?? String(e)}`,
      ),
    );
  }

  private async write(entry: AuditEntry): Promise<void> {
    let email = entry.actor?.email ?? null;
    if (!email && entry.actor?.id) {
      const u = await this.prisma.user.findUnique({
        where: { id: entry.actor.id },
        select: { email: true },
      });
      email = u?.email ?? null;
    }

    const data: Prisma.AuditLogUncheckedCreateInput = {
      actorId: entry.actor?.id ?? null,
      actorEmail: email,
      actorRole: entry.actor?.role ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId ?? null,
      ipAddress: entry.actor?.ip ?? null,
    };
    if (entry.before != null) data.before = this.toJson(entry.before);
    if (entry.after != null) data.after = this.toJson(entry.after);

    await this.prisma.auditLog.create({ data });
  }

  private toJson(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }
}
