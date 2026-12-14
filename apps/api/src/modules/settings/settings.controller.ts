import { Body, Controller, Get, Param, Patch } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { SettingsService } from "./settings.service";
import { UpdateSettingDto } from "./dto/update-setting.dto";

@Roles("admin")
@Controller("settings")
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  async all() {
    return { success: true, data: await this.settings.all() };
  }

  @Patch(":key")
  async update(
    @Param("key") key: string,
    @Body() dto: UpdateSettingDto,
    @CurrentActor() actor: AuditActor,
  ) {
    const row = await this.settings.set(key, dto.value, actor);
    return { success: true, data: row };
  }
}
