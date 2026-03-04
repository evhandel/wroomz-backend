import { IsArray, IsObject, IsOptional } from "class-validator";
import {
  RaceSettings,
  RacePenalties,
  RaceResult,
  StintAnalysis,
  StintsByPilots,
} from "wroomz-types";

export class RaceDetailsDto {
  @IsObject()
  @IsOptional()
  teamsAndPilots?: Record<string, any>;

  @IsObject()
  @IsOptional()
  settings?: RaceSettings;

  @IsObject()
  @IsOptional()
  penalties?: RacePenalties;

  @IsArray()
  @IsOptional()
  results?: RaceResult[];

  @IsObject()
  @IsOptional()
  lapsNotDelimiters?: Record<string, any>;

  @IsObject()
  @IsOptional()
  stintByPilots?: StintsByPilots;

  @IsObject()
  @IsOptional()
  rawData?: Record<string, any>;

  @IsObject()
  @IsOptional()
  calculatedData?: Record<string, StintAnalysis[]>;
}
