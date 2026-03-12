import { MigrationInterface, QueryRunner } from "typeorm";

export class MergeRaceDetailsIntoRace1741100000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add 8 JSONB columns to race table
    await queryRunner.query(`
      ALTER TABLE "race"
        ADD COLUMN "teamsAndPilots" jsonb,
        ADD COLUMN "settings" jsonb,
        ADD COLUMN "penalties" jsonb,
        ADD COLUMN "results" jsonb,
        ADD COLUMN "lapsNotDelimiters" jsonb,
        ADD COLUMN "stintByPilots" jsonb,
        ADD COLUMN "rawData" jsonb,
        ADD COLUMN "calculatedData" jsonb
    `);

    // 2. Copy data from race_details into race
    await queryRunner.query(`
      UPDATE "race"
      SET
        "teamsAndPilots" = rd."teamsAndPilots",
        "settings" = rd."settings",
        "penalties" = rd."penalties",
        "results" = rd."results",
        "lapsNotDelimiters" = rd."lapsNotDelimiters",
        "stintByPilots" = rd."stintByPilots",
        "rawData" = rd."rawData",
        "calculatedData" = rd."calculatedData"
      FROM "race_details" rd
      WHERE rd."raceId" = "race"."id"
    `);

    // 3. Drop race_details table
    await queryRunner.query(`DROP TABLE "race_details"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Recreate race_details table
    await queryRunner.query(`
      CREATE TABLE "race_details" (
        "id" SERIAL PRIMARY KEY,
        "raceId" integer UNIQUE NOT NULL,
        "teamsAndPilots" jsonb,
        "settings" jsonb,
        "penalties" jsonb,
        "results" jsonb,
        "lapsNotDelimiters" jsonb,
        "stintByPilots" jsonb,
        "rawData" jsonb,
        "calculatedData" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "FK_race_details_race" FOREIGN KEY ("raceId")
          REFERENCES "race"("id") ON DELETE CASCADE
      )
    `);

    // 2. Copy data back from race to race_details
    await queryRunner.query(`
      INSERT INTO "race_details" (
        "raceId",
        "teamsAndPilots",
        "settings",
        "penalties",
        "results",
        "lapsNotDelimiters",
        "stintByPilots",
        "rawData",
        "calculatedData"
      )
      SELECT
        "id",
        "teamsAndPilots",
        "settings",
        "penalties",
        "results",
        "lapsNotDelimiters",
        "stintByPilots",
        "rawData",
        "calculatedData"
      FROM "race"
    `);

    // 3. Drop the 8 JSONB columns from race
    await queryRunner.query(`
      ALTER TABLE "race"
        DROP COLUMN "teamsAndPilots",
        DROP COLUMN "settings",
        DROP COLUMN "penalties",
        DROP COLUMN "results",
        DROP COLUMN "lapsNotDelimiters",
        DROP COLUMN "stintByPilots",
        DROP COLUMN "rawData",
        DROP COLUMN "calculatedData"
    `);
  }
}
