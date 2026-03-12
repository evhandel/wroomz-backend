import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import {
  RaceSettings,
  RacePenalties,
  RaceResult,
  StintAnalysis,
  StintsByPilots,
} from "@evhandel/wroomz-types";

@Entity()
export class Race {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ default: false })
  isPublished!: boolean;

  @Column("jsonb", { nullable: true })
  teamsAndPilots!: any[] | null;

  @Column("jsonb", { nullable: true })
  settings!: RaceSettings | null;

  @Column("jsonb", { nullable: true })
  penalties!: RacePenalties | null;

  @Column("jsonb", { nullable: true })
  results!: RaceResult[] | null;

  @Column("jsonb", { nullable: true })
  lapsNotDelimiters!: Record<string, any> | null;

  @Column("jsonb", { nullable: true })
  stintByPilots!: StintsByPilots | null;

  @Column("jsonb", { nullable: true })
  rawData!: Record<string, any> | null;

  @Column("jsonb", { nullable: true })
  calculatedData!: Record<string, StintAnalysis[]> | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
