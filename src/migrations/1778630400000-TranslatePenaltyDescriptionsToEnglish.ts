import { MigrationInterface, QueryRunner } from "typeorm";

export class TranslatePenaltyDescriptionsToEnglish1778630400000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Backfill: replace the three Russian penalty descriptions written by
    // 1762300000000-RestructurePenaltiesAndAddAutoChargeFlag with their English
    // equivalents. Only items[].description is touched; all other fields on
    // each item (id, teamNumber, seconds, source, servedInRace) and the
    // surrounding penalties object (disqualifiedTeams) are preserved.
    //
    // Idempotent: if a row already has English descriptions (or any other
    // value not in the CASE) the row is left semantically unchanged.
    await queryRunner.query(`
      DO $$
      DECLARE
        r RECORD;
        new_items jsonb;
        item jsonb;
        i int;
        desc_old text;
        desc_new text;
      BEGIN
        FOR r IN
          SELECT id, "penalties"
          FROM "race"
          WHERE "penalties" IS NOT NULL
            AND jsonb_typeof("penalties"->'items') = 'array'
        LOOP
          new_items := '[]'::jsonb;
          FOR i IN 0..(jsonb_array_length(r."penalties"->'items') - 1) LOOP
            item := r."penalties"->'items'->i;
            desc_old := item->>'description';
            desc_new := CASE desc_old
              WHEN 'Ручной штраф'              THEN 'Manual penalty'
              WHEN 'Превышение лимита стинта'  THEN 'Stint limit exceeded'
              WHEN 'Минимум на пилота'         THEN 'Pilot minimum'
              ELSE desc_old
            END;
            IF desc_new IS DISTINCT FROM desc_old THEN
              item := jsonb_set(item, '{description}', to_jsonb(desc_new));
            END IF;
            new_items := new_items || jsonb_build_array(item);
          END LOOP;

          UPDATE "race"
          SET "penalties" = jsonb_set(r."penalties", '{items}', new_items)
          WHERE id = r.id;
        END LOOP;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Mirror up() with English → Russian to deterministically restore the
    // strings written by 1762300000000-RestructurePenaltiesAndAddAutoChargeFlag.
    //
    // Note: this only round-trips rows that were translated by up(). If new
    // rows were inserted with English descriptions after up() ran, down()
    // will rewrite them to Russian — which is the intended revert semantics
    // (it puts the DB back into the post-1762300000000, pre-1778630400000
    // state).
    await queryRunner.query(`
      DO $$
      DECLARE
        r RECORD;
        new_items jsonb;
        item jsonb;
        i int;
        desc_old text;
        desc_new text;
      BEGIN
        FOR r IN
          SELECT id, "penalties"
          FROM "race"
          WHERE "penalties" IS NOT NULL
            AND jsonb_typeof("penalties"->'items') = 'array'
        LOOP
          new_items := '[]'::jsonb;
          FOR i IN 0..(jsonb_array_length(r."penalties"->'items') - 1) LOOP
            item := r."penalties"->'items'->i;
            desc_old := item->>'description';
            desc_new := CASE desc_old
              WHEN 'Manual penalty'       THEN 'Ручной штраф'
              WHEN 'Stint limit exceeded' THEN 'Превышение лимита стинта'
              WHEN 'Pilot minimum'        THEN 'Минимум на пилота'
              ELSE desc_old
            END;
            IF desc_new IS DISTINCT FROM desc_old THEN
              item := jsonb_set(item, '{description}', to_jsonb(desc_new));
            END IF;
            new_items := new_items || jsonb_build_array(item);
          END LOOP;

          UPDATE "race"
          SET "penalties" = jsonb_set(r."penalties", '{items}', new_items)
          WHERE id = r.id;
        END LOOP;
      END $$;
    `);
  }
}
