import { Module } from "@nestjs/common";
import { RoomsController } from "./rooms.controller";
import { RoomsOpsController } from "./rooms-ops.controller";
import { RoomTypesAdminController } from "./room-types-admin.controller";
import { RoomTypesMediaController } from "./room-types-media.controller";
import { RoomsAdminController } from "./rooms-admin.controller";
import { RoomsService } from "./rooms.service";
import { MediaService } from "./media.service";

@Module({
  controllers: [
    RoomsController,
    RoomsOpsController,
    RoomTypesAdminController,
    RoomTypesMediaController,
    RoomsAdminController,
  ],
  providers: [RoomsService, MediaService],
  exports: [RoomsService],
})
export class RoomsModule {}
