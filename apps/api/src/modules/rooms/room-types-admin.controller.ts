import { Body, Controller, Delete, Param, Patch, Post } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { RoomsService } from "./rooms.service";
import { CreateRoomTypeDto } from "./dto/create-room-type.dto";
import { UpdateRoomTypeDto } from "./dto/update-room-type.dto";

@Roles("admin")
@Controller("room-types")
export class RoomTypesAdminController {
  constructor(private readonly rooms: RoomsService) {}

  @Post()
  async create(
    @Body() dto: CreateRoomTypeDto,
    @CurrentActor() actor: AuditActor,
  ) {
    return { success: true, data: await this.rooms.createRoomType(dto, actor) };
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateRoomTypeDto,
    @CurrentActor() actor: AuditActor,
  ) {
    return {
      success: true,
      data: await this.rooms.updateRoomType(id, dto, actor),
    };
  }

  @Delete(":id")
  async remove(@Param("id") id: string, @CurrentActor() actor: AuditActor) {
    return { success: true, data: await this.rooms.deleteRoomType(id, actor) };
  }
}
