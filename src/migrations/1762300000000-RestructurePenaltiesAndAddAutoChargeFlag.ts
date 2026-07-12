import { MigrationInterface, QueryRunner } from "typeorm";

export class RestructurePenaltiesAndAddAutoChargeFlag1762300000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 0. gen_random_uuid() lives in pgcrypto. None of the prior migrations
    //    enables it, so do it here. Idempotent.
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    // 1. settings: add autoChargePenaltiesForLimits = true everywhere it is
    //    missing. Mirrors 1746000000000-AddKartHasFixedNumberToRaceSettings.
    await queryRunner.query(`
      UPDATE "race"
      SET "settings" = "settings" || jsonb_build_object('autoChargePenaltiesForLimits', true)
      WHERE "settings" IS NOT NULL
        AND NOT ("settings" ? 'autoChargePenaltiesForLimits')
    `);

    // 2. penalties: transpose three Record<teamNumber, seconds> dictionaries
    //    into a flat items[] array of Penalty objects.
    //
    //    Edge cases handled:
    //      - penalties IS NULL                       → row skipped (WHERE clause)
    //      - any of the three dicts missing/null     → COALESCE to '{}'::jsonb
    //      - dicts are empty {}                      → jsonb_each yields zero rows
    //      - disqualifiedTeams already present       → preserved via COALESCE
    //      - already-migrated row (has 'items' key)  → skipped to keep up() rerunnable
    //      - seconds value not numeric               → coerced via ::int (will raise on
    //                                                  garbage, which is what we want —
    //                                                  fail loudly rather than silently
    //                                                  drop the entry)
    await queryRunner.query(`
      DO $$
      DECLARE
        r RECORD;
        items jsonb;
        manual_dict jsonb;
        stint_dict jsonb;
        pilot_dict jsonb;
        dsq jsonb;
        kv RECORD;
      BEGIN
        FOR r IN
          SELECT id, "penalties"
          FROM "race"
          WHERE "penalties" IS NOT NULL
            AND NOT ("penalties" ? 'items')
        LOOP
          items := '[]'::jsonb;
          manual_dict := COALESCE(r."penalties"->'penaltiesManual',        '{}'::jsonb);
          stint_dict  := COALESCE(r."penalties"->'penaltiesByStintLimit',  '{}'::jsonb);
          pilot_dict  := COALESCE(r."penalties"->'penaltiesByPilotLimit',  '{}'::jsonb);
          dsq         := COALESCE(r."penalties"->'disqualifiedTeams',      '[]'::jsonb);

          FOR kv IN SELECT key, value FROM jsonb_each(manual_dict) LOOP
            items := items || jsonb_build_array(jsonb_build_object(
              'id',          gen_random_uuid()::text,
              'teamNumber',  kv.key,
              'seconds',     (kv.value)::int,
              'description', 'Ручной штраф',
              'source',      'manual',
              'servedInRace', false
            ));
          END LOOP;

          FOR kv IN SELECT key, value FROM jsonb_each(stint_dict) LOOP
            items := items || jsonb_build_array(jsonb_build_object(
              'id',          gen_random_uuid()::text,
              'teamNumber',  kv.key,
              'seconds',     (kv.value)::int,
              'description', 'Превышение лимита стинта',
              'source',      'stintLimit',
              'servedInRace', ((kv.value)::int = 0)
            ));
          END LOOP;

          FOR kv IN SELECT key, value FROM jsonb_each(pilot_dict) LOOP
            items := items || jsonb_build_array(jsonb_build_object(
              'id',          gen_random_uuid()::text,
              'teamNumber',  kv.key,
              'seconds',     (kv.value)::int,
              'description', 'Минимум на пилота',
              'source',      'pilotLimit',
              'servedInRace', ((kv.value)::int = 0)
            ));
          END LOOP;

          UPDATE "race"
          SET "penalties" = jsonb_build_object(
            'items', items,
            'disqualifiedTeams', dsq
          )
          WHERE id = r.id;
        END LOOP;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. penalties: collapse items[] back into the three dictionaries.
    //    Group by source × teamNumber and SUM seconds (multiple items for the
    //    same team/source merge into one entry, matching the lossy old shape).
    //
    //    Items with a source outside {manual, stintLimit, pilotLimit} are
    //    dropped silently — by design, the old shape has no place for them.
    //    This is acceptable because down() is only used to verify the
    //    migration on dev; production never round-trips through it.
    await queryRunner.query(`
      DO $$
      DECLARE
        r RECORD;
        manual_dict jsonb;
        stint_dict jsonb;
        pilot_dict jsonb;
        dsq jsonb;
        item jsonb;
        i int;
        team text;
        secs int;
        src text;
        existing int;
      BEGIN
        FOR r IN
          SELECT id, "penalties"
          FROM "race"
          WHERE "penalties" IS NOT NULL
            AND ("penalties" ? 'items')
        LOOP
          manual_dict := '{}'::jsonb;
          stint_dict  := '{}'::jsonb;
          pilot_dict  := '{}'::jsonb;
          dsq         := COALESCE(r."penalties"->'disqualifiedTeams', '[]'::jsonb);

          IF jsonb_typeof(r."penalties"->'items') = 'array' THEN
            FOR i IN 0..(jsonb_array_length(r."penalties"->'items') - 1) LOOP
              item := r."penalties"->'items'->i;
              team := item->>'teamNumber';
              secs := COALESCE((item->>'seconds')::int, 0);
              src  := item->>'source';

              IF team IS NULL OR src IS NULL THEN
                CONTINUE;
              END IF;

              IF src = 'manual' THEN
                existing := COALESCE((manual_dict->>team)::int, 0);
                manual_dict := manual_dict || jsonb_build_object(team, existing + secs);
              ELSIF src = 'stintLimit' THEN
                existing := COALESCE((stint_dict->>team)::int, 0);
                stint_dict := stint_dict || jsonb_build_object(team, existing + secs);
              ELSIF src = 'pilotLimit' THEN
                existing := COALESCE((pilot_dict->>team)::int, 0);
                pilot_dict := pilot_dict || jsonb_build_object(team, existing + secs);
              END IF;
              -- unknown sources are skipped intentionally
            END LOOP;
          END IF;

          UPDATE "race"
          SET "penalties" = jsonb_build_object(
            'penaltiesManual',        manual_dict,
            'penaltiesByStintLimit',  stint_dict,
            'penaltiesByPilotLimit',  pilot_dict,
            'disqualifiedTeams',      dsq
          )
          WHERE id = r.id;
        END LOOP;
      END $$;
    `);

    // 2. settings: drop the autoChargePenaltiesForLimits key.
    await queryRunner.query(`
      UPDATE "race"
      SET "settings" = "settings" - 'autoChargePenaltiesForLimits'
      WHERE "settings" IS NOT NULL
        AND "settings" ? 'autoChargePenaltiesForLimits'
    `);

    // pgcrypto is intentionally left enabled. Dropping a database-wide
    // extension on revert is too aggressive — other migrations may eventually
    // want gen_random_uuid().
  }
}
