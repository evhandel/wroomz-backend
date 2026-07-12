import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOrganizer1746500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add nullable organizer column to user
    await queryRunner.query(
      `ALTER TABLE "user" ADD COLUMN "organizer" varchar NULL`,
    );

    // 2. Backfill the wroomz legacy team user (teamName='Wroomz' OR logoKey='wroomz')
    //    to organizer='wroomz'. Other TEAM users remain NULL until SUPERADMIN assigns them.
    await queryRunner.query(
      `UPDATE "user"
         SET "organizer" = 'wroomz'
         WHERE "role" = 'TEAM'
           AND ("teamName" = 'Wroomz' OR "logoKey" = 'wroomz')`,
    );

    // 3. Add organizer column to race with default 'wroomz'.
    //    Existing rows get the default; new rows must always have a value.
    await queryRunner.query(
      `ALTER TABLE "race" ADD COLUMN "organizer" varchar NOT NULL DEFAULT 'wroomz'`,
    );

    // 4. Backfill race.organizer from the owner's organizer where the owner has one.
    //    Rows whose owner has organizer=NULL keep the default 'wroomz'.
    await queryRunner.query(
      `UPDATE "race" AS r
         SET "organizer" = u."organizer"
         FROM "user" AS u
         WHERE r."ownerId" = u."id"
           AND u."organizer" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "race" DROP COLUMN IF EXISTS "organizer"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN IF EXISTS "organizer"`,
    );
  }
}
