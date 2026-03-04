import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from "typeorm";
import { Race } from "./Race";
import {
  RaceSettings,
  RacePenalties,
  RaceResult,
  StintAnalysis,
  StintsByPilots,
} from "wroomz-types";

@Entity()
export class RaceDetails {
  @PrimaryGeneratedColumn()
  id!: number;

  @OneToOne(() => Race, (race: Race) => race.details)
  @JoinColumn()
  race!: Race;

  @Column("jsonb", { nullable: true })
  teamsAndPilots!: Record<string, any>;

  @Column("jsonb", { nullable: true })
  settings!: RaceSettings;

  @Column("jsonb", { nullable: true })
  penalties!: RacePenalties;

  @Column("jsonb", { nullable: true })
  results!: RaceResult[];

  @Column("jsonb", { nullable: true })
  lapsNotDelimiters!: Record<string, any>;

  @Column("jsonb", { nullable: true })
  stintByPilots!: StintsByPilots;

  @Column("jsonb", { nullable: true })
  rawData!: Record<string, any>;

  @Column("jsonb", { nullable: true })
  calculatedData!: Record<string, StintAnalysis[]>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
