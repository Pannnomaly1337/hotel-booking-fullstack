import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  Min,
} from "class-validator";

export class CreateRoomTypeDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: "slug must be lowercase letters, numbers, and dashes",
  })
  slug!: string;

  @IsString()
  @MaxLength(2000)
  description!: string;

  @IsNumber()
  @IsPositive()
  basePrice!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  baseCost?: number;

  @IsInt()
  @Min(1)
  maxAdults!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxChildren?: number;

  @IsString()
  @MaxLength(50)
  bedType!: string;

  @IsInt()
  @Min(1)
  sizeSqm!: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];
}
