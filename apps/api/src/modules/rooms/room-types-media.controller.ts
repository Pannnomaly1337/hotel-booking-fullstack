import { Body, Controller, Param, Post, Put } from "@nestjs/common";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentActor } from "../../common/decorators/current-actor.decorator";
import type { AuditActor } from "../audit/audit.types";
import { RoomsService } from "./rooms.service";
import { MediaService } from "./media.service";
import { UpdateRoomTypeImagesDto } from "./dto/update-room-type-images.dto";

@Roles("manager", "admin")
@Controller("room-types")
export class RoomTypesMediaController {
  constructor(
    private readonly rooms: RoomsService,
    private readonly media: MediaService,
  ) {}

  @Post(":id/images/signature")
  signature(@Param("id") id: string) {
    return {
      success: true,
      data: this.media.signUpload(`hotelhub/room-types/${id}`),
    };
  }

  @Put(":id/images")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateRoomTypeImagesDto,
    @CurrentActor() actor: AuditActor,
  ) {
    return {
      success: true,
      data: await this.rooms.updateRoomTypeImages(id, dto.images, actor),
    };
  }
}
