import { Body, Controller, Delete, Param, Patch, Post } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { RoomsService } from "./rooms.service";
import { CreateRoomDto } from "./dto/create-room.dto";
import { UpdateRoomDto } from "./dto/update-room.dto";

@Roles("admin")
@Controller("rooms")
export class RoomsAdminController {
  constructor(private readonly rooms: RoomsService) {}

  @Post()
  async create(@Body() dto: CreateRoomDto, @CurrentActor() actor: AuditActor) {
    return { success: true, data: await this.rooms.createRoom(dto, actor) };
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateRoomDto,
    @CurrentActor() actor: AuditActor,
  ) {
    return { success: true, data: await this.rooms.updateRoom(id, dto, actor) };
  }

  @Delete(":id")
  async remove(@Param("id") id: string, @CurrentActor() actor: AuditActor) {
    return { success: true, data: await this.rooms.deleteRoom(id, actor) };
  }
}
