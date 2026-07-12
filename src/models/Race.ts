import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import {
  RaceSettings,
  RacePenalties,
  RaceResult,
  StintAnalysis,
  StintsByPilots,
  Organizer,
} from "@evhandel/wroomz-types";
import { User } from "./User";

@Entity()
export class Race {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ type: "varchar", default: "wroomz" })
  organizer!: Organizer;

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

  @Index("idx_race_owner")
  @Column()
  ownerId!: number;

  @ManyToOne(() => User, (user) => user.races, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "ownerId" })
  owner!: User;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
