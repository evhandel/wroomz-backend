import {
  IsString,
  IsBoolean,
  IsOptional,
  IsNotEmpty,
  IsObject,
  IsArray,
  IsIn,
} from "class-validator";
import { Expose } from "class-transformer";
import {
  RaceSettings,
  RacePenalties,
  RaceResult,
  StintAnalysis,
  StintsByPilots,
  Organizer,
} from "@evhandel/wroomz-types";

const ORGANIZER_VALUES: Organizer[] = ["wroomz", "noorracing"];

export class CreateRaceDto {
  @Expose()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @Expose()
  @IsOptional()
  @IsIn(ORGANIZER_VALUES)
  organizer?: Organizer;

  @Expose()
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @Expose()
  @IsArray()
  @IsOptional()
  teamsAndPilots?: any[];

  @Expose()
  @IsObject()
  @IsOptional()
  settings?: RaceSettings;

  @Expose()
  @IsObject()
  @IsOptional()
  penalties?: RacePenalties;

  @Expose()
  @IsArray()
  @IsOptional()
  results?: RaceResult[];

  @Expose()
  @IsObject()
  @IsOptional()
  lapsNotDelimiters?: Record<string, any>;

  @Expose()
  @IsObject()
  @IsOptional()
  stintByPilots?: StintsByPilots;

  @Expose()
  @IsObject()
  @IsOptional()
  rawData?: Record<string, any>;

  @Expose()
  @IsObject()
  @IsOptional()
  calculatedData?: Record<string, StintAnalysis[]>;
}

export class UpdateRaceDto {
  @Expose()
  @IsString()
  @IsOptional()
  name?: string;

  @Expose()
  @IsOptional()
  @IsIn(ORGANIZER_VALUES)
  organizer?: Organizer;

  @Expose()
  @IsBoolean()
  @IsOptional()
  isPublished?: boolean;

  @Expose()
  @IsArray()
  @IsOptional()
  teamsAndPilots?: any[];

  @Expose()
  @IsObject()
  @IsOptional()
  settings?: RaceSettings;

  @Expose()
  @IsObject()
  @IsOptional()
  penalties?: RacePenalties;

  @Expose()
  @IsArray()
  @IsOptional()
  results?: RaceResult[];

  @Expose()
  @IsObject()
  @IsOptional()
  lapsNotDelimiters?: Record<string, any>;

  @Expose()
  @IsObject()
  @IsOptional()
  stintByPilots?: StintsByPilots;

  @Expose()
  @IsObject()
  @IsOptional()
  rawData?: Record<string, any>;

  @Expose()
  @IsObject()
  @IsOptional()
  calculatedData?: Record<string, StintAnalysis[]>;
}
