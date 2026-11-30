import { Controller, Get, Param, Query } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser, AuthUser } from "../../common/decorators/current-user.decorator";
import { AuditService } from "./audit.service";
import { AuditQueryDto } from "./dto/audit-query.dto";

@Roles("manager", "admin")
@Controller("audit-logs")
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  async list(@Query() query: AuditQueryDto, @CurrentUser() user: AuthUser) {
    const data = await this.audit.list(query, user.role);
    return { success: true, data };
  }

  @Get("timeline/:entity/:entityId")
  async timeline(
    @Param("entity") entity: string,
    @Param("entityId") entityId: string,
    @CurrentUser() user: AuthUser,
  ) {
    const data = await this.audit.timeline(entity, entityId, user.role);
    return { success: true, data };
  }
}
