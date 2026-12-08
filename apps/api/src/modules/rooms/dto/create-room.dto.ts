import { IsInt, IsString, Max, Min } from "class-validator";

export class CreateRoomDto {
  @IsInt()
  @Min(1)
  @Max(9999)
  roomNumber!: number;

  @IsInt()
  @Min(0)
  @Max(200)
  floor!: number;

  @IsString()
  roomTypeId!: string;
}
