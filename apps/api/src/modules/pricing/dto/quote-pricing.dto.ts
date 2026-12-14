import { IsDateString, IsString } from "class-validator";

export class QuotePricingDto {
  @IsString()
  roomTypeId!: string;

  @IsDateString()
  checkIn!: string;

  @IsDateString()
  checkOut!: string;
}
