import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from "class-validator";
import { PricingRuleType } from "@prisma/client";

const TYPES = Object.values(PricingRuleType);

export class CreatePricingRuleDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsIn(TYPES)
  type!: PricingRuleType;

  @IsNumber()
  @Min(-100)
  @Max(1000)
  adjustmentPct!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsString()
  roomTypeId?: string;

  @ValidateIf((o) => o.type === PricingRuleType.date_range)
  @IsDateString()
  startDate?: string;

  @ValidateIf((o) => o.type === PricingRuleType.date_range)
  @IsDateString()
  endDate?: string;

  @ValidateIf((o) => o.type === PricingRuleType.day_of_week)
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek?: number[];

  @ValidateIf((o) => o.type === PricingRuleType.length_of_stay)
  @IsInt()
  @Min(1)
  minNights?: number;

  @ValidateIf((o) => o.type === PricingRuleType.occupancy)
  @IsNumber()
  @Min(0)
  @Max(100)
  minOccupancy?: number;

  @ValidateIf((o) => o.type === PricingRuleType.lead_time && o.minLeadDays !== undefined)
  @IsInt()
  @Min(0)
  minLeadDays?: number;

  @ValidateIf((o) => o.type === PricingRuleType.lead_time && o.maxLeadDays !== undefined)
  @IsInt()
  @Min(0)
  maxLeadDays?: number;
}
