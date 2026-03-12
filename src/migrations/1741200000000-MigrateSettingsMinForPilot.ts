import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrateSettingsMinForPilot1741200000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Migrate settings: replace minForPilotIfTwo/Three/Four with minForPilotByTeamSize
    await queryRunner.query(`
      UPDATE "race"
      SET "settings" = (
        "settings"
          - 'minForPilotIfTwo'
          - 'minForPilotIfThree'
          - 'minForPilotIfFour'
      ) || jsonb_build_object(
        'minForPilotByTeamSize', jsonb_build_object(
          '2', ("settings"->>'minForPilotIfTwo')::int,
          '3', ("settings"->>'minForPilotIfThree')::int,
          '4', ("settings"->>'minForPilotIfFour')::int,
          '5', 30,
          '6', 25
        )
      )
      WHERE "settings" IS NOT NULL
        AND "settings" ? 'minForPilotIfTwo'
    `);

    // 2. Migrate teamsAndPilots: replace pilotOne/Two/Three/Four with pilots[]
    await queryRunner.query(`
      DO $$
      DECLARE
        r RECORD;
        new_teams jsonb;
        team jsonb;
        pilots jsonb;
        i int;
      BEGIN
        FOR r IN
          SELECT id, "teamsAndPilots"
          FROM "race"
          WHERE "teamsAndPilots" IS NOT NULL
        LOOP
          new_teams := '[]'::jsonb;

          FOR i IN 0..(jsonb_array_length(r."teamsAndPilots") - 1) LOOP
            team := r."teamsAndPilots"->i;
            pilots := '[]'::jsonb;

            IF team->>'pilotOne' IS NOT NULL THEN
              pilots := pilots || to_jsonb(team->>'pilotOne');
            END IF;
            IF team->>'pilotTwo' IS NOT NULL THEN
              pilots := pilots || to_jsonb(team->>'pilotTwo');
            END IF;
            IF team->>'pilotThree' IS NOT NULL THEN
              pilots := pilots || to_jsonb(team->>'pilotThree');
            END IF;
            IF team->>'pilotFour' IS NOT NULL THEN
              pilots := pilots || to_jsonb(team->>'pilotFour');
            END IF;

            team := (team
              - 'pilotOne'
              - 'pilotTwo'
              - 'pilotThree'
              - 'pilotFour'
            ) || jsonb_build_object('pilots', pilots);

            new_teams := new_teams || jsonb_build_array(team);
          END LOOP;

          UPDATE "race"
          SET "teamsAndPilots" = new_teams
          WHERE id = r.id;
        END LOOP;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Revert settings: extract minForPilotByTeamSize back to individual keys
    await queryRunner.query(`
      UPDATE "race"
      SET "settings" = (
        "settings" - 'minForPilotByTeamSize'
      ) || jsonb_build_object(
        'minForPilotIfTwo', ("settings"->'minForPilotByTeamSize'->>'2')::int,
        'minForPilotIfThree', ("settings"->'minForPilotByTeamSize'->>'3')::int,
        'minForPilotIfFour', ("settings"->'minForPilotByTeamSize'->>'4')::int
      )
      WHERE "settings" IS NOT NULL
        AND "settings" ? 'minForPilotByTeamSize'
    `);

    // 2. Revert teamsAndPilots: convert pilots[] back to pilotOne/Two/Three/Four
    await queryRunner.query(`
      DO $$
      DECLARE
        r RECORD;
        new_teams jsonb;
        team jsonb;
        pilots jsonb;
        i int;
      BEGIN
        FOR r IN
          SELECT id, "teamsAndPilots"
          FROM "race"
          WHERE "teamsAndPilots" IS NOT NULL
        LOOP
          new_teams := '[]'::jsonb;

          FOR i IN 0..(jsonb_array_length(r."teamsAndPilots") - 1) LOOP
            team := r."teamsAndPilots"->i;
            pilots := team->'pilots';

            team := team - 'pilots';

            IF pilots IS NOT NULL THEN
              IF jsonb_array_length(pilots) >= 1 THEN
                team := team || jsonb_build_object('pilotOne', pilots->>0);
              END IF;
              IF jsonb_array_length(pilots) >= 2 THEN
                team := team || jsonb_build_object('pilotTwo', pilots->>1);
              END IF;
              IF jsonb_array_length(pilots) >= 3 THEN
                team := team || jsonb_build_object('pilotThree', pilots->>2);
              END IF;
              IF jsonb_array_length(pilots) >= 4 THEN
                team := team || jsonb_build_object('pilotFour', pilots->>3);
              END IF;
            END IF;

            new_teams := new_teams || jsonb_build_array(team);
          END LOOP;

          UPDATE "race"
          SET "teamsAndPilots" = new_teams
          WHERE id = r.id;
        END LOOP;
      END $$;
    `);
  }
}
