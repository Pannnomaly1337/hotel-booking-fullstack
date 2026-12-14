import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import type { AuditActor } from "../audit/audit.types";

export const SETTING_DEFAULTS: Record<string, string> = {
  "pricing.max_increase_pct": "100",
};

const NUMERIC_SETTINGS = new Set<string>(["pricing.max_increase_pct"]);

@Injectable()
export class SettingsService {
  private readonly cache = new Map<string, string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async get(key: string): Promise<string> {
    const cached = this.cache.get(key);
    if (cached !== undefined) return cached;
    const row = await this.prisma.setting.findUnique({ where: { key } });
    const value = row?.value ?? SETTING_DEFAULTS[key] ?? "";
    this.cache.set(key, value);
    return value;
  }

  async getNumber(key: string, fallback: number): Promise<number> {
    const n = Number(await this.get(key));
    return Number.isFinite(n) ? n : fallback;
  }

  async all(): Promise<Record<string, string>> {
    const rows = await this.prisma.setting.findMany();
    const merged: Record<string, string> = { ...SETTING_DEFAULTS };
    for (const r of rows) merged[r.key] = r.value;
    return merged;
  }

  async set(key: string, value: string, actor: AuditActor) {
    if (!(key in SETTING_DEFAULTS)) {
      throw new BadRequestException(`Unknown setting: ${key}`);
    }
    if (NUMERIC_SETTINGS.has(key)) {
      const n = Number(value);
      if (!Number.isFinite(n) || n < 0) {
        throw new BadRequestException(`${key} must be a number >= 0`);
      }
    }
    const before = await this.prisma.setting.findUnique({ where: { key } });
    const after = await this.prisma.setting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
    this.cache.set(key, value);
    this.audit.record({
      actor,
      action: before ? "updated" : "created",
      entity: "setting",
      entityId: key,
      before,
      after,
    });
    return after;
  }
}