import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export const STAFF_ASSIGNABLE_ROLES = [
  "frontdesk",
  "housekeeping",
  "manager",
  "admin",
] as const;

export class CreateStaffDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsString()
  @MinLength(8, { message: "Password must be at least 8 characters" })
  @MaxLength(128)
  password!: string;

  @IsIn(STAFF_ASSIGNABLE_ROLES)
  role!: (typeof STAFF_ASSIGNABLE_ROLES)[number];
}
