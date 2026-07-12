import { MigrationInterface, QueryRunner } from "typeorm";

export class AddKartHasFixedNumberToRaceSettings1746000000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "race"
      SET "settings" = "settings" || jsonb_build_object('kartHasFixedNumber', true)
      WHERE "settings" IS NOT NULL
        AND NOT ("settings" ? 'kartHasFixedNumber')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "race"
      SET "settings" = "settings" - 'kartHasFixedNumber'
      WHERE "settings" IS NOT NULL
        AND "settings" ? 'kartHasFixedNumber'
    `);
  }
}
