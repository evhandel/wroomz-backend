# Wroomz Backend — Claude Context

Express 5 + TypeORM 0.3 + Postgres HTTP API for Wroomz. Deploys to Railway via Docker; migrations run automatically on start.

## Three-repo layout

- `wroomz-backend` (this repo) — REST API consumed by `../wroomz-frontend`.
- `../wroomz-frontend` — React SPA client.
- `../wroomz-types` — shared npm package `@evhandel/wroomz-types`. DB models, API DTOs, domain types flow from here into both consumer repos.

Cross-repo workflow: edit types in `../wroomz-types/src/`, bump version, `npm publish`, then `npm install @evhandel/wroomz-types@latest` here. See `../wroomz-types/CLAUDE.md`. During cross-repo work `package.json` may point at `file:../wroomz-types`; that **does not work in Railway** and must be reverted to a published version before deploy.

## Stack & bootstrap

- Express 5, TypeORM 0.3, Postgres, `jsonwebtoken`, `bcrypt`, `class-validator` + `class-transformer`, `express-rate-limit`.
- Entry point: `src/app.ts`.
  - `reflect-metadata` is imported on line 1 — required before any TypeORM decorator metadata is read.
  - `dotenv.config()` runs on line 3, before any imports that touch env (DB config, JWT secret).
  - Body parser is applied twice: `express.json({ limit: "50mb" })` is scoped to `/api/races` only (`app.ts:18-22`) so huge JSONB payloads pass; everything else uses default `express.json()` (line 25). **When adding routes that accept large bodies, wire the 50mb parser explicitly.**
  - CORS: single string via `CORS_ORIGIN` env (line 28), default `http://localhost:3000`. Not an array.
  - Health check: `GET /health` (lines 31–33).
  - `AppDataSource.initialize()` blocks before `app.listen()` (lines 53–64).
- `src/app.ts:15` defaults `PORT` to 3000, but `.env.example` sets 3005. Keep `PORT=3005` in local `.env` to match the frontend's default `REACT_APP_API_URL`.

## TypeORM — two configs

Two separate files that must stay in sync when paths change:

- `src/config/database.ts` — used by the **application** at runtime. Entity / migration paths flip on `NODE_ENV`: dev uses `src/**/*.ts`, prod uses `dist/**/*.js` (lines 9–15). `synchronize: false`; `logging: !isProd`.
- `typeorm.config.ts` (repo root) — used by the **TypeORM CLI** (`typeorm migration:*`). Same dev/prod path switching; `logging: true` always (noisy on `migration:run`, useful when debugging).

## Models

- `src/models/User.ts`: id, firstName, lastName, email (unique), password (bcrypt), `role` (varchar, default `'TEAM'`), `teamName` (nullable), `logoKey` (nullable), `@OneToMany races`, createdAt, updatedAt.
- `src/models/Race.ts`: id, name, isPublished (default false), 8 JSONB columns (`teamsAndPilots`, `settings`, `penalties`, `results`, `lapsNotDelimiters`, `stintByPilots`, `rawData`, `calculatedData`), `ownerId` (integer, FK `user.id` ON DELETE RESTRICT, indexed `idx_race_owner`), `@ManyToOne owner`, createdAt, updatedAt.
- No entity lifecycle hooks. No unique indexes beyond `user.email`.

## Migrations

Files in `src/migrations/`, timestamp-prefixed (unix-seconds with trailing zeros, **not** `Date.now()`-ms). In order:

1. `1714800000000-InitialSchemaWithRenamings`
2. `1741100000000-MergeRaceDetailsIntoRace` — denormalization; all JSONB columns moved from `race_details` into `race`.
3. `1741200000000-MigrateSettingsMinForPilot` — raw JSONB surgery: `minForPilotIfTwo/Three/Four → minForPilotByTeamSize`, `pilotOne/Two/… → pilots[]`.
4. `1745500000000-AddRolesAndOwnership` — adds `role/teamName/logoKey` to `user`; promotes superadmin (env `SUPERADMIN_EMAIL`, else `id=1`); creates or reuses a "Wroomz" legacy team user; backfills `race.ownerId`; adds FK and index.

All `down()` methods are implemented (rollback is intentionally non-destructive — the legacy user row is not deleted, since post-migration data may already depend on it).

CLI: `npm run migration:generate|run|revert|create|show`. Railway auto-runs migrations on every deploy via `railway.json` `startCommand: "npm run migration:run && npm run start:prod"`.

## Auth & authorization

- JWT issued by `AuthService` (`src/services/AuthService.ts`). Payload: `{ id, email, role }`. TTL 24h.
- `JWT_SECRET` is required at module load (throws, lines 9–11).
- `authMiddleware` (`src/middleware/authMiddleware.ts`) rejects tokens missing `role` (lines 41–46) with `"Token is stale — please log in again"` — forces re-login after the role rollout. `optionalAuthMiddleware` silently drops stale tokens instead (lines 78–81).
- `superadminMiddleware` — 401 if no user, 403 if `role !== 'SUPERADMIN'`.
- `raceOwnershipMiddleware` — 404 if race missing; 403 unless `role === 'SUPERADMIN' || race.ownerId === user.id`. Chained into `src/routes/privateRaceRoutes.ts` on PUT `/:id` and DELETE `/:id`.
- Rate limiting (`src/middleware/rateLimitMiddleware.ts`): login 10 / 15min; admin writes 30 / 15min.
- **Registration is removed.** No `/api/auth/register`, no `RegisterDto`, no invite code. Account creation happens via `POST /api/admin/users` (superadmin only).

## Endpoints

- Auth: `POST /api/auth/login`.
- Public races (`optionalAuthMiddleware`): `GET /api/public/races`, `GET /api/public/races/:id`. Anonymous requests see only `isPublished=true`.
- Private races (`authMiddleware`): `POST /api/races`, `PUT /api/races/:id`, `DELETE /api/races/:id`. `createRace` stamps `ownerId = req.user.id`. List/detail responses include `ownerId`, `teamName`, `logoKey` via `leftJoinAndSelect('race.owner', 'owner')`.
- Admin (`authMiddleware + superadminMiddleware`): `GET/POST/PUT/DELETE /api/admin/users`. `deleteTeamUser` forbids self-delete, deleting a SUPERADMIN, and deleting a user that owns races (409 with race count).
- Health: `GET /health`.

All race CRUD lives in `RaceController` — there is no `RaceService`.

## Env vars

`.env.example` lists: `PORT` (3005 locally), `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `CORS_ORIGIN`. Commented hints: `SUPERADMIN_EMAIL`, `LEGACY_TEAM_EMAIL` (read only by the roles migration). `INVITE_CODE` was removed along with registration.

## Scripts

- `npm run dev` — nodemon + ts-node, hot reload.
- `npm run start:prod` — `tsc && tsconfig-paths/register && node dist/app.js`.
- `npm run create-user` — interactive CLI at `src/scripts/createFirstUser.ts` (Russian prompts; rewrite to English when touched). Guarded by a count check to prevent seeding on a non-empty users table. Post-roles migration, users created here default to `role='TEAM'` with no `teamName`/`logoKey`.

## Gotchas

- **Shared types linkage** — `@evhandel/wroomz-types` in `package.json` is currently `file:../wroomz-types` for local dev. This will fail on Railway (the sibling checkout is absent). Revert to a published semver version before deploy.
- **No logger** — everything is `console.log` / `console.error`.
- **Error middleware** (`src/app.ts:44-50`) — dev responses include `err.message`; prod sanitizes.
- **Port mismatch** — `src/app.ts:15` defaults to 3000, `.env.example` to 3005. Keep `.env`'s `PORT=3005` to match the frontend.
- **CLI TypeORM config logs everything** (`typeorm.config.ts:28`) — fine for `migration:run`, noisy when reused for other tools.
