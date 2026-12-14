import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditEntry } from "./audit.types";
import { AuditQueryDto } from "./dto/audit-query.dto";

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

  async list(query: AuditQueryDto, viewerRole: string) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const where = this.buildWhere(query, viewerRole);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async timeline(entity: string, entityId: string, viewerRole: string) {
    return this.prisma.auditLog.findMany({
      where: { entity, entityId, ...this.roleScope(viewerRole) },
      orderBy: { createdAt: "asc" },
    });
  }

  private roleScope(viewerRole: string): Prisma.AuditLogWhereInput {
    if (viewerRole === "admin") return {};
    return { OR: [{ actorRole: { not: viewerRole } }, { actorRole: null }] };
  }

  private buildWhere(query: AuditQueryDto, viewerRole: string): Prisma.AuditLogWhereInput {
    const where: Prisma.AuditLogWhereInput = { ...this.roleScope(viewerRole) };
    if (query.actorId) where.actorId = query.actorId;
    if (query.entity) where.entity = query.entity;
    if (query.action) where.action = query.action;
    if (query.from || query.to) {
      const createdAt: Prisma.DateTimeFilter = {};
      if (query.from) createdAt.gte = new Date(query.from);
      if (query.to) createdAt.lte = new Date(query.to);
      where.createdAt = createdAt;
    }
    return where;
  }
}
