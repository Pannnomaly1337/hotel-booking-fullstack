import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { STAFF_ASSIGNABLE_ROLES } from "./create-staff.dto";

export class UpdateStaffDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsIn(STAFF_ASSIGNABLE_ROLES)
  role?: (typeof STAFF_ASSIGNABLE_ROLES)[number];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
