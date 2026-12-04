import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { UsersService } from "./users.service";
import { CreateStaffDto } from "./dto/create-staff.dto";
import { UpdateStaffDto } from "./dto/update-staff.dto";

@Roles("admin")
@Controller("staff")
export class StaffAdminController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async list() {
    return { success: true, data: await this.users.listStaff() };
  }

  @Post()
  async create(
    @Body() dto: CreateStaffDto,
    @CurrentActor() actor: AuditActor,
  ) {
    return { success: true, data: await this.users.createStaff(dto, actor) };
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateStaffDto,
    @CurrentActor() actor: AuditActor,
  ) {
    return {
      success: true,
      data: await this.users.updateStaff(id, dto, actor),
    };
  }
}
