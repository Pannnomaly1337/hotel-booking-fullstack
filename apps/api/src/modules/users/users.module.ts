import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { UsersController } from "./users.controller";
import { StaffAdminController } from "./staff-admin.controller";

@Module({
  controllers: [UsersController, StaffAdminController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
