import { Module } from "@nestjs/common";
import { RoomsController } from "./rooms.controller";
import { RoomsOpsController } from "./rooms-ops.controller";
import { RoomTypesAdminController } from "./room-types-admin.controller";
import { RoomsAdminController } from "./rooms-admin.controller";
import { RoomsService } from "./rooms.service";

@Module({
  controllers: [
    RoomsController,
    RoomsOpsController,
    RoomTypesAdminController,
    RoomsAdminController,
  ],
  providers: [RoomsService],
  exports: [RoomsService],
})
export class RoomsModule {}
