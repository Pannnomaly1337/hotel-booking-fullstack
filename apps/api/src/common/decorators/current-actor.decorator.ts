import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { AuditActor } from "../../modules/audit/audit.types";

export const CurrentActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuditActor => {
    const req = ctx.switchToHttp().getRequest();
    const user = req.user as { id?: string; role?: string } | undefined;
    const fwd = req.headers?.["x-forwarded-for"];
    return {
      id: user?.id ?? null,
      role: user?.role ?? null,
      ip: req.ip ?? (Array.isArray(fwd) ? fwd[0] : fwd) ?? null,
    };
  },
);
