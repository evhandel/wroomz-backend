import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import type { UserRole, Organizer } from "@evhandel/wroomz-types";
import { Race } from "./Race";

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  firstName!: string;

  @Column()
  lastName!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  password!: string;

  @Column({ default: "TEAM" })
  role!: UserRole;

  @Column({ type: "varchar", nullable: true })
  teamName!: string | null;

  @Column({ type: "varchar", nullable: true })
  logoKey!: string | null;

  @Column({ type: "varchar", nullable: true })
  organizer!: Organizer | null;

  @OneToMany(() => Race, (race) => race.owner)
  races!: Race[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
