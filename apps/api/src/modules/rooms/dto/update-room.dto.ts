import { IsInt, IsOptional, Max, Min } from "class-validator";

export class UpdateRoomDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(9999)
  roomNumber?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(200)
  floor?: number;
}
