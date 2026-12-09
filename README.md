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
bun run prisma:seed
bun run start:dev
```

Set `JWT_SECRET`, `JWT_EXPIRES_IN_SECONDS` (default 7 days), and super-admin credentials in `.env` (see `.env.example`). The seed creates or updates the initial **Super Admin** account.

API listens on `http://localhost:3000` by default. Check `GET /health` for liveness and database connectivity.

For frontend integration (types, endpoints, errors, roles), see **[docs/FRONTEND_API_REFERENCE.md](./docs/FRONTEND_API_REFERENCE.md)**.

## Authentication

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public | Email + password → JWT and user profile |
| `GET` | `/auth/me` | Bearer JWT | Current user profile |
| `POST` | `/auth/invite` | Super Admin | Create user with email, password, and role (no email confirmation) |
| `GET` | `/users` | Super Admin | Paginated list of users |
| `PATCH` | `/users/:id/status` | Super Admin | Set `isActive` (inactive users cannot log in) |
| `DELETE` | `/users/:id` | Super Admin | Remove user |

**Roles** (assignable via invite): `OPERATIONAL_CONTROL`, `MAIN_TANK_OPERATOR`, `FRONT_SUPERVISOR`, `AUDITOR_VIEWER`. The seed super admin is `SUPER_ADMIN`; additional super admins cannot be created through invite.

Example login:

```bash
curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"change-me-on-first-login"}'
```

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