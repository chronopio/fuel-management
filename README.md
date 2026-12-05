# Fuel Management API

NestJS backend for fuel supply, requisition, and consumption management (central tank, work fronts, equipment consumption, roles, audit, and reports).

## Stack

- [NestJS](https://nestjs.com/) + TypeScript
- [Prisma](https://www.prisma.io/) + PostgreSQL
- Bun for installs and scripts (npm/yarn also work)

## Prerequisites

- Bun (or Node.js 20+)
- PostgreSQL 15+ (local or Docker)

## Setup

```bash
cp .env.example .env
bun install
bun run prisma:generate
bun run prisma:migrate
bun run start:dev
```

API listens on `http://localhost:3000` by default. Check `GET /health` for liveness and database connectivity.

### Database with Docker

```bash
docker compose up -d
```

Uses the `DATABASE_URL` from `.env.example` when Postgres runs via the included `docker-compose.yml`.

## Scripts

| Script | Description |
| --- | --- |
| `start:dev` | API with watch mode |
| `build` | Compile to `dist/` |
| `test` | Unit tests |
| `test:e2e` | End-to-end tests |
| `lint` / `lint:check` | ESLint |
| `prisma:migrate` | Apply migrations in development |
| `prisma:studio` | Prisma data browser |

## Project layout

```
src/
  database/     Prisma module and service
  shared/       Filters, interceptors, exceptions, pagination DTOs
  app.module.ts Application root
  main.ts       Bootstrap (CORS, Helmet, global filter/interceptor)
prisma/
  schema.prisma Models and migrations (domain schema added per module)
```

## Planned modules (from system proposal)

1. Auth, roles, post-submit lock, corrections, audit log
2. Master catalogs (equipment, fronts, tanks, operators)
3. Main tank intake and dispatch
4. Front requests and dispatch tracking
5. Front receipt and equipment consumption (+10% alerts)
6. Statistics and reports (Excel/PDF)
7. PWA client (separate repo) with offline sync

Database tables are defined incrementally in `prisma/schema.prisma` as each module is implemented.