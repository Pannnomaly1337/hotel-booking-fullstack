import { Body, Controller, Delete, Param, Post } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { RoomsService } from "./rooms.service";
import { CreateRoomDto } from "./dto/create-room.dto";

@Roles("admin")
@Controller("rooms")
export class RoomsAdminController {
  constructor(private readonly rooms: RoomsService) {}

  @Post()
  async create(@Body() dto: CreateRoomDto, @CurrentActor() actor: AuditActor) {
    return { success: true, data: await this.rooms.createRoom(dto, actor) };
  }

  @Delete(":id")
  async remove(@Param("id") id: string, @CurrentActor() actor: AuditActor) {
    return { success: true, data: await this.rooms.deleteRoom(id, actor) };
  }
}
