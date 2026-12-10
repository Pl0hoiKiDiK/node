# Innogram

Innogram is an internship project for a social web application. This repository uses npm workspaces and Turborepo. It contains a NestJS Core API, an Express authentication service, a NestJS notifications consumer, and a Next.js client. Core provides the public API and forwards authentication to the Express service; notifications and the client still have startup scaffolds.

## Requirements

- Node.js 24.15.0 or newer in the 24.x line (`.nvmrc` pins the CI version)
- npm 11.x
- Docker Desktop with Compose for containerized development

## Getting started

Run these commands from the repository root to install dependencies and prepare the local environment:

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d postgres redis rabbitmq
```

Core and Auth require PostgreSQL; Auth also requires Redis. Replace the two authentication secret placeholders in `.env` before starting them. Build Core, apply its migrations, and start the development servers:

```powershell
npm run build --workspace @innogram/shared
npm run build --workspace core
npm run migration:run --workspace core
npm run dev
```

Open `http://localhost:3000` for the client. The Core API, auth service, and notifications service expose `/health` on ports 3001, 3002, and 3003 respectively. Each returns `{"status":"ok"}`.

Core's migrations create the `auth`, `main`, and `notification` schemas and the initial entity tables. Open `http://localhost:3001/api` for the Core Swagger UI. See the [Core API guide](apps/core/README.md) for post CRUD, media upload, feed, and protected data routes, and the [Auth guide](apps/auth/README.md) for signup, login, refresh, logout, and Google OAuth setup.

To build and run all applications and infrastructure in containers instead, use `npm run docker:up`, then `docker compose exec core npm run migration:run --workspace core`. Stop the containers with `npm run docker:down`. The `.env` file supplies local Compose settings and is ignored by Git. Replace placeholder credentials before starting the stack. Core loads the root `.env` through `@nestjs/config`, and Auth loads it through Node's `--env-file-if-exists` flag. Process environment variables take precedence over file values.

## Environment variables

Copy `.env.example` to `.env` before running Docker Compose. Compose reads `.env` from the repository root. Core uses `DATABASE_URL` when present or the individual `POSTGRES_*` values to connect to PostgreSQL; Compose supplies the container host name. All applications use their `PORT` process variable; Compose sets each container's `PORT` to its internal port. Other variables in `.env.example` prepare the local infrastructure or reserve names for later features.

| Variable | Purpose |
| --- | --- |
| `CLIENT_PORT`, `CORE_PORT`, `AUTH_PORT`, `NOTIFICATIONS_PORT` | Host ports published by Compose; defaults are 3000–3003 |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT` | Local PostgreSQL database connection; `POSTGRES_PORT` also sets the published host port |
| `DATABASE_URL` | Optional Core and Auth PostgreSQL connection string; leave empty to use `POSTGRES_*` settings |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Local Redis connection settings; Compose publishes port 6379 by default |
| `RABBITMQ_USER`, `RABBITMQ_PASSWORD` | Local RabbitMQ credentials |
| `RABBITMQ_PORT`, `RABBITMQ_MANAGEMENT_PORT` | Published host ports for messaging and the management UI |
| `RABBITMQ_URL` | Local host connection string reserved for the later notifications consumer |
| `CLIENT_URL`, `CORE_SERVICE_URL`, `AUTH_SERVICE_URL`, `NOTIFICATIONS_SERVICE_URL` | Local service addresses; Core uses `CLIENT_URL` as its allowed CORS origin |
| `JWT_SECRET`, `AUTH_INTERNAL_SECRET` | Distinct random secrets for JWT signing and Core-to-Auth requests; replace both placeholders locally |
| `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `COOKIE_SECURE` | Token lifetimes and HTTPS-only cookie setting |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Optional Google OAuth web client credentials and callback URL |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Email delivery placeholders for the later notifications implementation |
| `UPLOAD_PATH`, `MAX_FILE_SIZE` | Core media directory and maximum size per uploaded file in bytes (default 10 MiB) |
| `NODE_ENV`, `LOG_LEVEL` | Development mode and logging level placeholders |

Never commit `.env` or real passwords, tokens, and OAuth credentials. `.env.example` contains development placeholders only.

## Root commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start workspace development servers |
| `npm run build` | Build all applications |
| `npm run lint` | Run ESLint in all applications |
| `npm run typecheck` | Check TypeScript in all applications |
| `npm test` | Run the Core API unit test |
| `npm run migration:generate --workspace core -- src/database/migrations/NameOfChange` | Generate a Core migration from compiled entity classes |
| `npm run migration:run --workspace core` | Apply pending Core database migrations after building Core |
| `npm run migration:show --workspace core` | Show Core migration status |
| `npm run test:e2e --workspace core` | Run the Core API HTTP and PostgreSQL tests |
| `npm run test:integration --workspace auth` | Run Auth HTTP, PostgreSQL, and Redis integration tests |
| `npm run docker:build` | Build the four application images |
| `npm run docker:up` | Build and start the full container stack |
| `npm run docker:infra` | Start PostgreSQL, Redis, and RabbitMQ |
| `npm run docker:down` | Stop the container stack |

Each application has its own setup guide: [Core API](apps/core/README.md), [auth](apps/auth/README.md), [notifications](apps/notifications/README.md), and [client](apps/client/README.md). The `packages/shared` workspace contains reusable health status values and types; `packages/types` is reserved for future shared types.

## Git workflow

Create feature branches from `dev` using names such as `feature/INO-1`. Open pull requests into `dev` for mentor review. Keep `main` for production-ready changes.
