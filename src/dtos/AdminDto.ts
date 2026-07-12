import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MinLength,
  IsOptional,
  IsIn,
  ValidateIf,
} from "class-validator";
import { Expose } from "class-transformer";
import type { Organizer } from "@evhandel/wroomz-types";

const ORGANIZER_VALUES: Organizer[] = ["wroomz", "noorracing"];

export class CreateTeamUserDto {
  @Expose()
  @IsEmail()
  email!: string;

  @Expose()
  @IsString()
  @MinLength(6)
  password!: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @Expose()
  @IsString()
  @IsNotEmpty()
  teamName!: string;

  @Expose()
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  logoKey?: string | null;

  @Expose()
  @ValidateIf((_o, v) => v !== null)
  @IsIn(ORGANIZER_VALUES)
  organizer!: Organizer | null;
}

export class UpdateTeamUserDto {
  @Expose()
  @IsOptional()
  @IsEmail()
  email?: string;

  @Expose()
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @Expose()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @Expose()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lastName?: string;

  @Expose()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  teamName?: string;

  @Expose()
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  logoKey?: string | null;

  @Expose()
  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsIn(ORGANIZER_VALUES)
  organizer?: Organizer | null;
}
