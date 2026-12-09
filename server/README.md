# Task Manager API

Express + TypeScript REST API with JWT auth, Drizzle ORM and PostgreSQL (Supabase).

## Setup

```bash
npm install

Add Your .env using the .env.example Tempalte

npm run db:push          

npm run dev              
```

Use `npm run db:generate` + `npm run db:migrate` instead of `db:push` if you want SQL migration files.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the server and restart it when files change |
| `npm start` | Start the server |
| `npm test` | Run the tests (no database needed) |
| `npm run typecheck` | Type-check the whole project |
| `npm run db:seed` | Add a demo user with sample tasks (runs once) |

## Project layout

```
src/
  routes/         URL -> controller mapping
  controllers/    Read the request, validate it with Zod, send the response
  services/       Business logic (ownership checks, completion dates, stats)
  repositories/   All database queries (Drizzle)
  validators/     Zod schemas for request bodies and params
  middleware/     JWT auth and error handling
  db/             Drizzle client and table schema
  config/env.ts   Loads and validates environment variables
types/index.d.ts  Shared TypeScript types
tests/            API tests
```

## Endpoints

Logging in or registering sets two httpOnly cookies: `token` (access token, 15 minutes) and `refreshToken` (7 days, only sent to `/auth/*`). `POST /auth/refresh` swaps a refresh token for a new pair; each refresh token works once, and logging out revokes it. Every endpoint except `/health` and `/auth/*` needs the `token` cookie.

| Method | Path | Body |
| --- | --- | --- |
| POST | `/auth/register` | `{ email, password }` |
| POST | `/auth/login` | `{ email, password }` |
| POST | `/auth/refresh` | |
| POST | `/auth/logout` | |
| GET | `/auth/me` | |
| GET | `/tasks` | |
| POST | `/tasks` | `{ title, description?, status?, priority? }` |
| GET | `/tasks/:id` | |
| PATCH | `/tasks/:id` | any of `{ title, description, status, priority }` |
| DELETE | `/tasks/:id` | |
| GET | `/stats` | |

- `status`: `todo` | `in-progress` | `done`
- `priority`: `low` | `medium` | `high`
- When a task moves to `done` its `completedAt` is set; moving it back clears it.
- `/stats` returns `{ total, completed, pending, averageCompletionTimeHours }` for the logged-in user.
- Asking for another user's task returns `404`, so the API never reveals whether that task exists.

## Docker

From the project root (one level up):

```bash
cp .env.example .env      # set POSTGRES_PASSWORD and JWT_SECRET
docker compose up --build
```

This starts Postgres and the API on http://localhost:4000. The API container applies the migrations in `drizzle/` before it starts.

When you change `src/db/schema.ts`, run `npm run db:generate` to create a new migration file and commit it.

## Demo data

`npm run db:seed` creates a demo account with 24 made-up tasks spread over the last six weeks, so the dashboard and forecast have something to show. It only runs once: if the demo user already exists, it does nothing.

- Email: `demo-user@gmail.com`
- Password: `12345678`

With Docker: `docker compose exec server npm run db:seed`
