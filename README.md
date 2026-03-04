# wroomz-backend

REST API backend for managing racing events — races, teams, pilots, results, and detailed race data.

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express 5.1
- **ORM**: TypeORM 0.3
- **Database**: PostgreSQL
- **Auth**: JWT (jsonwebtoken + bcrypt)
- **Validation**: class-validator + class-transformer
- **Deploy**: Railway

## Project Structure

```
src/
├── app.ts                  # Entry point, Express setup, route mounting
├── config/
│   └── database.ts         # TypeORM DataSource configuration
├── controllers/
│   ├── AuthController.ts   # Register, login
│   ├── RaceController.ts   # CRUD for races (with transactions)
│   └── RaceDetailsController.ts
├── dtos/
│   ├── RaceDto.ts          # CreateRaceDto, UpdateRaceDto
│   └── RaceDetailsDto.ts
├── middleware/
│   ├── authMiddleware.ts   # authMiddleware, optionalAuthMiddleware
│   └── validationMiddleware.ts
├── migrations/
│   └── 1714800000000-InitialSchemaWithRenamings.ts
├── models/
│   ├── User.ts
│   ├── Race.ts
│   └── RaceDetails.ts
├── routes/
│   ├── authRoutes.ts
│   ├── publicRaceRoutes.ts
│   ├── publicRaceDetailsRoutes.ts
│   ├── privateRaceRoutes.ts
│   ├── privateRaceDetailsRoutes.ts
│   ├── raceRoutes.ts           # Legacy, not mounted
│   ├── raceDetailsRoutes.ts    # Legacy, not mounted
│   └── userRoutes.ts
├── scripts/
│   └── createFirstUser.ts     # Interactive CLI to create admin user
└── services/
    └── AuthService.ts         # Register, login, JWT generation/verification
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
JWT_SECRET=your-secret-key
NODE_ENV=development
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

| Script | Description |
|--------|-------------|
| `dev` | Start dev server with nodemon + ts-node |
| `start` | Start with ts-node (no hot reload) |
| `start:prod` | Start compiled JS in production mode |
| `build` | Compile TypeScript to `dist/` |
| `create-user` | Interactive script to create a user |
| `migration:run` | Run pending migrations |
| `migration:generate` | Generate migration from entity changes |
| `migration:create` | Create empty migration file |
| `migration:revert` | Revert last migration |
| `migration:show` | Show migration status |

## API Endpoints

### Public

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT token |
| GET | `/api/public/races` | List published races (all if authenticated) |
| GET | `/api/public/races/:id` | Get published race by ID (any if authenticated) |
| GET | `/api/public/race-details/:id` | Get race details by ID |
| GET | `/api/users` | List all users |

### Private (requires `Authorization: Bearer <token>`)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/races` | Create race |
| PUT | `/api/races/:id` | Update race |
| DELETE | `/api/races/:id` | Delete race |
| POST | `/api/race-details` | Create race details |
| PUT | `/api/race-details/:id` | Update race details |
| DELETE | `/api/race-details/:id` | Delete race details |

## Data Models

### User

| Field | Type | Notes |
|-------|------|-------|
| id | int | PK, auto-increment |
| firstName | string | |
| lastName | string | |
| email | string | unique |
| password | string | bcrypt hashed |
| createdAt | timestamp | |
| updatedAt | timestamp | |

### Race

| Field | Type | Notes |
|-------|------|-------|
| id | int | PK, auto-increment |
| name | string | |
| isPublished | boolean | default: false |
| createdAt | timestamp | |
| updatedAt | timestamp | |

**Relations**: OneToOne → RaceDetails

### RaceDetails

| Field | Type | Notes |
|-------|------|-------|
| id | int | PK, auto-increment |
| raceId | int | FK → Race, unique, cascade delete |
| teamsAndPilots | jsonb | nullable |
| settings | jsonb | nullable |
| penalties | jsonb | nullable |
| results | jsonb | nullable |
| lapsNotDelimiters | jsonb | nullable |
| stintByPilots | jsonb | nullable |
| rawData | jsonb | nullable |
| calculatedData | jsonb | nullable |
| createdAt | timestamp | |
| updatedAt | timestamp | |

## Deploy

Deployed on [Railway](https://railway.app) via `railway.json`:

- **Build**: `npm install && npm run build`
- **Start**: `npm run start:prod`

Environment variables (PORT, DB_*, JWT_SECRET, NODE_ENV) are configured in Railway dashboard.
