import { MigrationInterface, QueryRunner } from "typeorm";
import bcrypt from "bcrypt";
import crypto from "crypto";

export class AddRolesAndOwnership1745500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add role/teamName/logoKey columns to user
    await queryRunner.query(`
      ALTER TABLE "user"
        ADD COLUMN "role" varchar NOT NULL DEFAULT 'TEAM',
        ADD COLUMN "teamName" varchar NULL,
        ADD COLUMN "logoKey" varchar NULL
    `);

    // 2. Promote superadmin
    const superadminEmail = process.env.SUPERADMIN_EMAIL;
    if (superadminEmail) {
      const result = await queryRunner.query(
        `UPDATE "user" SET "role" = 'SUPERADMIN' WHERE "email" = $1 RETURNING "id"`,
        [superadminEmail],
      );
      console.log(
        `[AddRolesAndOwnership] Promoted user to SUPERADMIN via SUPERADMIN_EMAIL (${superadminEmail}): ${JSON.stringify(result)}`,
      );
    } else {
      const result = await queryRunner.query(
        `UPDATE "user" SET "role" = 'SUPERADMIN' WHERE "id" = 1 RETURNING "id"`,
      );
      console.log(
        `[AddRolesAndOwnership] Promoted user id=1 to SUPERADMIN (fallback): ${JSON.stringify(result)}`,
      );
    }

    // 3. Find/create legacy team user
    let legacyUserId: number | null = null;

    const existingByTeam = await queryRunner.query(
      `SELECT "id" FROM "user" WHERE "teamName" = 'Wroomz' LIMIT 1`,
    );
    if (existingByTeam && existingByTeam.length > 0) {
      legacyUserId = existingByTeam[0].id;
      console.log(
        `[AddRolesAndOwnership] Found existing legacy user by teamName='Wroomz', id=${legacyUserId}`,
      );
    }

    if (legacyUserId === null && process.env.LEGACY_TEAM_EMAIL) {
      const existingByEmail = await queryRunner.query(
        `SELECT "id" FROM "user" WHERE "email" = $1 LIMIT 1`,
        [process.env.LEGACY_TEAM_EMAIL],
      );
      if (existingByEmail && existingByEmail.length > 0) {
        legacyUserId = existingByEmail[0].id;
        await queryRunner.query(
          `UPDATE "user" SET "teamName" = 'Wroomz', "logoKey" = 'wroomz' WHERE "id" = $1`,
          [legacyUserId],
        );
        console.log(
          `[AddRolesAndOwnership] Re-used user id=${legacyUserId} from LEGACY_TEAM_EMAIL (${process.env.LEGACY_TEAM_EMAIL}); set teamName/logoKey`,
        );
      }
    }

    if (legacyUserId === null) {
      const email = process.env.LEGACY_TEAM_EMAIL || "wroomz-legacy@wroomz.local";
      const plainPassword = crypto.randomBytes(18).toString("base64url");
      const hashedPassword = await bcrypt.hash(plainPassword, 10);

      const inserted = await queryRunner.query(
        `INSERT INTO "user" ("firstName", "lastName", "email", "password", "role", "teamName", "logoKey")
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING "id"`,
        ["Wroomz", "Legacy", email, hashedPassword, "TEAM", "Wroomz", "wroomz"],
      );
      legacyUserId = inserted[0].id;

      const banner = "=".repeat(72);
      console.log(
        `\n${banner}\n` +
          `[AddRolesAndOwnership] CREATED LEGACY TEAM USER\n` +
          `  id       : ${legacyUserId}\n` +
          `  email    : ${email}\n` +
          `  password : ${plainPassword}\n` +
          `  ROTATE THIS PASSWORD IMMEDIATELY AFTER MIGRATION.\n` +
          `${banner}\n`,
      );
    }

    // 4. Add ownerId to race, backfill, set NOT NULL, FK + index
    await queryRunner.query(
      `ALTER TABLE "race" ADD COLUMN "ownerId" integer NULL`,
    );
    await queryRunner.query(
      `UPDATE "race" SET "ownerId" = $1 WHERE "ownerId" IS NULL`,
      [legacyUserId],
    );
    await queryRunner.query(
      `ALTER TABLE "race" ALTER COLUMN "ownerId" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "race" ADD CONSTRAINT "FK_race_owner" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE RESTRICT`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_race_owner" ON "race"("ownerId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_race_owner"`);
    await queryRunner.query(
      `ALTER TABLE "race" DROP CONSTRAINT IF EXISTS "FK_race_owner"`,
    );
    await queryRunner.query(
      `ALTER TABLE "race" DROP COLUMN IF EXISTS "ownerId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN IF EXISTS "logoKey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN IF EXISTS "teamName"`,
    );
    await queryRunner.query(`ALTER TABLE "user" DROP COLUMN IF EXISTS "role"`);
  }
}
