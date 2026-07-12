# wroomz-backend

REST API backend for managing racing events — races, teams, pilots, results, and detailed race data.

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express 5.1
- **ORM**: TypeORM 0.3
- **Database**: PostgreSQL
- **Auth**: JWT (jsonwebtoken + bcrypt)
- **Validation**: class-validator + class-transformer
- **Shared Types**: [wroomz-types](../wroomz-types) (local package)
- **Deploy**: Railway

## Project Structure

```
src/
├── app.ts                  # Entry point, Express setup, route mounting
├── config/
│   └── database.ts         # TypeORM DataSource configuration
├── controllers/
│   ├── AdminController.ts  # Superadmin-only team user management
│   ├── AuthController.ts   # Login
│   └── RaceController.ts   # CRUD for races
├── dtos/
│   ├── AdminDto.ts         # CreateTeamUserDto, UpdateTeamUserDto
│   ├── AuthDto.ts          # LoginDto
│   └── RaceDto.ts          # CreateRaceDto, UpdateRaceDto
├── middleware/
│   ├── authMiddleware.ts   # authMiddleware, optionalAuthMiddleware
│   ├── raceOwnershipMiddleware.ts
│   ├── rateLimitMiddleware.ts
│   ├── superadminMiddleware.ts
│   └── validationMiddleware.ts
├── migrations/
│   ├── 1714800000000-InitialSchemaWithRenamings.ts
│   ├── 1741100000000-MergeRaceDetailsIntoRace.ts
│   ├── 1741200000000-MigrateSettingsMinForPilot.ts
│   └── 1745500000000-AddRolesAndOwnership.ts
├── models/
│   ├── User.ts             # Includes role, teamName, logoKey
│   └── Race.ts             # Includes JSONB fields + ownerId FK
├── routes/
│   ├── adminRoutes.ts
│   ├── authRoutes.ts
│   ├── publicRaceRoutes.ts
│   └── privateRaceRoutes.ts
├── scripts/
│   └── createFirstUser.ts  # Interactive CLI to create admin user
├── services/
│   └── AuthService.ts      # Login, JWT generation/verification, password hashing
└── types/
    └── auth.ts             # JwtUserPayload type
```

## Setup

### Prerequisites

- Node.js 20+
- PostgreSQL

### Install

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and configure:

```
PORT=3005
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=eugene
DB_PASSWORD=
DB_NAME=wroomz
JWT_SECRET=
CORS_ORIGIN=http://localhost:3000
# SUPERADMIN_EMAIL=admin@example.com
# LEGACY_TEAM_EMAIL=legacy@wroomz.local
```

### Database

```bash
# Run migrations
npm run migration:run

# Create first user (interactive)
npm run create-user
```

### Run

```bash
# Development (with hot reload)
npm run dev

# Production
npm run build
npm run start:prod
```

## NPM Scripts

| Script               | Description                             |
| -------------------- | --------------------------------------- |
| `dev`                | Start dev server with nodemon + ts-node |
| `start`              | Start with ts-node (no hot reload)      |
| `start:prod`         | Start compiled JS in production mode    |
| `build`              | Compile TypeScript to `dist/`           |
| `clean`              | Remove `dist/` directory                |
| `create-user`        | Interactive script to create a user     |
| `migration:run`      | Run pending migrations                  |
| `migration:generate` | Generate migration from entity changes  |
| `migration:create`   | Create empty migration file             |
| `migration:revert`   | Revert last migration                   |
| `migration:show`     | Show migration status                   |

## API Endpoints

### Public

| Method | Path                    | Description                                          |
| ------ | ----------------------- | ---------------------------------------------------- |
| POST   | `/api/auth/login`       | Login, returns JWT token                             |
| GET    | `/api/public/races`     | List published races (all races if authenticated)    |
| GET    | `/api/public/races/:id` | Get published race by ID (any race if authenticated) |

### Private (requires `Authorization: Bearer <token>`)

| Method | Path             | Description                                           |
| ------ | ---------------- | ----------------------------------------------------- |
| POST   | `/api/races`     | Create race (owned by authenticated user)             |
| PUT    | `/api/races/:id` | Update race (owner or SUPERADMIN only)                |
| DELETE | `/api/races/:id` | Delete race (owner or SUPERADMIN only)                |

### Admin (requires `Authorization: Bearer <token>` with `SUPERADMIN` role)

| Method | Path                    | Description                                         |
| ------ | ----------------------- | --------------------------------------------------- |
| GET    | `/api/admin/users`      | List all users                                      |
| POST   | `/api/admin/users`      | Create a new TEAM user                              |
| PUT    | `/api/admin/users/:id`  | Update a user                                       |
| DELETE | `/api/admin/users/:id`  | Delete a user (blocked if they own races)           |

## Data Models

### User

| Field     | Type      | Notes                              |
| --------- | --------- | ---------------------------------- |
| id        | int       | PK, auto-increment                 |
| firstName | string    |                                    |
| lastName  | string    |                                    |
| email     | string    | unique                             |
| password  | string    | bcrypt hashed                      |
| role      | string    | `SUPERADMIN` or `TEAM` (default)   |
| teamName  | string    | nullable                           |
| logoKey   | string    | nullable                           |
| createdAt | timestamp |                                    |
| updatedAt | timestamp |                                    |

### Race

| Field             | Type      | Notes                                                |
| ----------------- | --------- | ---------------------------------------------------- |
| id                | int       | PK, auto-increment                                   |
| name              | string    |                                                      |
| isPublished       | boolean   | default: false                                       |
| teamsAndPilots    | jsonb     | nullable                                             |
| settings          | jsonb     | nullable, typed as `RaceSettings`                    |
| penalties         | jsonb     | nullable, typed as `RacePenalties`                   |
| results           | jsonb     | nullable, typed as `RaceResult[]`                    |
| lapsNotDelimiters | jsonb     | nullable                                             |
| stintByPilots     | jsonb     | nullable, typed as `StintsByPilots`                  |
| rawData           | jsonb     | nullable                                             |
| calculatedData    | jsonb     | nullable, typed as `Record<string, StintAnalysis[]>` |
| ownerId           | int       | FK → user(id), ON DELETE RESTRICT, indexed           |
| createdAt         | timestamp |                                                      |
| updatedAt         | timestamp |                                                      |

> Types (`RaceSettings`, `RacePenalties`, `RaceResult`, `StintsByPilots`, `StintAnalysis`) are imported from the shared `wroomz-types` package.

## Architecture Notes

- **Route split**: Public routes (`/api/public/*`) are open to everyone; private routes (`/api/*`) require JWT authentication.
- **Optional auth on public routes**: Public race endpoints use `optionalAuthMiddleware` — authenticated users see all races, anonymous users see only published races (`isPublished: true`).
- **Roles**: Users have a `role` of `SUPERADMIN` or `TEAM`. Only superadmins can manage team users via `/api/admin/*`.
- **Race ownership**: Each race has an `ownerId`. Only the owner (or a SUPERADMIN) can update or delete a race.
- **Request size limit**: Express body parser is configured with a 50 MB limit to accommodate large race data payloads.
- **CORS**: Configured via `CORS_ORIGIN` environment variable (defaults to `http://localhost:3000`).
- **JWT**: Tokens expire in 24 hours; secret is read from `JWT_SECRET` env var. Tokens issued before role support are rejected with a "stale token" message.

## Deploy

Deployed on [Railway](https://railway.app) via `railway.json`:

- **Build**: `npm install && npm run build`
- **Start**: `npm run start:prod`

Environment variables (`PORT`, `DB_*`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV`, optional `SUPERADMIN_EMAIL`, optional `LEGACY_TEAM_EMAIL`) are configured in the Railway dashboard.
