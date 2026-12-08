import { IsBoolean } from "class-validator";

export class ArchiveRoomTypeDto {
  @IsBoolean()
  archived!: boolean;
}
