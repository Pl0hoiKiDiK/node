# Core API

This NestJS application connects to PostgreSQL through TypeORM and exposes a liveness endpoint:

```text
GET /health -> 200 {"status":"ok"}
```

The endpoint reports that the HTTP application is running. It does not check the database connection or Redis.

The first migration creates the PostgreSQL schemas `auth`, `main`, and `notification`. The next migration creates entity tables and their foreign keys. TypeORM schema synchronization is disabled, so database structure changes must be recorded in migrations.

## Data model

| Schema | Entities |
| --- | --- |
| `auth` | User, Account |
| `main` | Profile, Post, Comment, Asset, Chat, Message, ProfileConfiguration |
| `notification` | Notification |

The many-to-many relationships use explicit entities: PostAsset, ProfileFollow, ChatParticipant, MessageAsset, PostLike, CommentLike, and ProfileToProfileConfiguration. These tables have their own fields such as ordering, acceptance, and participant roles, so a bare join table would lose information. ProfileConfiguration is included because ProfileToProfileConfiguration needs a target table. Notifications also have a recipient profile so they can be associated with a user. IDs are UUID strings assigned by application code. The six feature modules register entity repositories. Users, profiles, and posts now expose foundation HTTP endpoints.

## Foundation API

Swagger UI is available at `http://localhost:3001/api`; the OpenAPI JSON is at `/api-json`. The current endpoints are:

| Resource | Endpoints | Notes |
| --- | --- | --- |
| Auth | `POST /auth/signup`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, Google OAuth routes | Core forwards authentication to the Express service and sets HttpOnly cookies. |
| Users | `POST /users`, `GET /users`, `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id` | All require a valid access token; create, update, and delete require an Admin user. |
| Profiles | `POST /profiles`, `GET /profiles/:id` | A signed-in user can create only their own profile. |
| Posts | `POST /posts`, `GET /posts`, `GET /posts/:id`, `PATCH /posts/:id`, `DELETE /posts/:id` | A signed-in user can create, edit, and delete posts on their own profile. `GET /posts` lists visible, non-archived posts. |
| Post views | `GET /posts/feed`, `GET /posts/mine`, `GET /posts/search?q=...` | The feed contains your posts and posts from accepted follows; `mine` includes your archived posts; search matches visible captions. |
| Archive | `PATCH /posts/:id/archive`, `PATCH /posts/:id/unarchive` | The owner can hide or restore a post. Archived posts are absent from lists, feeds, and other users' direct requests. |
| Media | `POST /assets`, `GET /assets/:id`, `GET /assets/:id/file`, `DELETE /assets/:id` | Upload one file as multipart field `file`; attach its ID to a post; delete it only after detaching it from every post. |

Sign up to create a user and profile together, then use the returned profile ID to create a post. For example, in PowerShell:

```powershell
$signup = Invoke-RestMethod -Method Post http://localhost:3001/auth/signup -ContentType 'application/json' -Body (@{ email = 'alex@example.com'; password = 'ChooseAStrongPassword123!'; username = 'alex_01'; displayName = 'Alex Smith'; birthday = '2000-01-01' } | ConvertTo-Json) -SessionVariable authSession
$postRecord = Invoke-RestMethod -Method Post http://localhost:3001/posts -ContentType 'application/json' -Body (@{ profileId = $signup.profileId; content = 'Hello, Innogram!' } | ConvertTo-Json) -WebSession $authSession
Invoke-RestMethod http://localhost:3001/posts -WebSession $authSession
Invoke-RestMethod -Method Patch "http://localhost:3001/posts/$($postRecord.id)" -ContentType 'application/json' -Body (@{ content = 'Updated post' } | ConvertTo-Json) -WebSession $authSession
Invoke-RestMethod -Method Delete "http://localhost:3001/posts/$($postRecord.id)" -WebSession $authSession
```

To add media, upload each image or video to `POST /assets` with the multipart field named `file`, then pass the returned IDs in `assetIds` when creating or updating a post. The order of IDs becomes the display order. An update with `assetIds: []` removes all attachments from that post; it does not delete the uploaded files. The asset owner can delete detached files with `DELETE /assets/:id`. A post accepts at most 10 distinct assets owned by its creator. Uploads accept PNG, JPEG, WebP, MP4, and WebM files up to `MAX_FILE_SIZE` bytes (10 MiB by default). `GET /assets/:id/file` supports byte-range requests so a video client can seek within a file. Uploaded files are saved under `UPLOAD_PATH`; Docker Compose stores them in the `uploads_data` volume. Keep this directory/volume when you want files to remain available.

All post list endpoints accept `page` (default 1, maximum 1,000,000), `limit` (default 20, maximum 50), `sortBy=createdAt|updatedAt`, and `sortOrder=ASC|DESC`. They return `{ "items": [...], "page": 1, "limit": 20, "total": 42 }`. `GET /posts` can also filter by `profileId` and search captions with `q`; `/posts/search` requires `q`. Results exclude archived posts and posts from private profiles unless you own or are accepted as a follower of the profile. `/posts/feed` includes your own non-archived posts and posts from profiles you follow, ordered by `updatedAt` descending by default. Follow management is planned for PR 5; until then, the feed uses existing `profiles_follows` records.

Requests are validated through a global NestJS validation pipe. Invalid fields return 400, missing records return 404, and duplicate usernames or referenced user deletions return 409. An HTTP interceptor logs successful requests; a global exception filter logs failures and returns a consistent JSON error shape without exposing unexpected server errors to clients. Logs include method, URL, status, and duration, but no request bodies. Helmet sets security headers, and CORS allows the origin in `CLIENT_URL` (default `http://localhost:3000`).

These endpoints establish authentication, post CRUD, media storage, and a basic feed. Following and reactions come in PR 5; real-time chat comes in PR 6.

## Run locally

From the repository root, start PostgreSQL and Redis, install dependencies, build Core, and apply all pending migrations. Copy `.env.example` only if `.env` does not already exist, then set two different random values of at least 32 characters for `JWT_SECRET` and `AUTH_INTERNAL_SECRET` in `.env`.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d postgres redis
npm ci
npm run build --workspace @innogram/shared
npm run build --workspace core
npm run migration:run --workspace core
npm run build --workspace auth
npm run dev --workspace auth
```

In a second terminal, start Core:

```powershell
npm run dev --workspace core
```

Copy the example only if you do not already have a local `.env`; keep your existing credentials otherwise. The NestJS app loads the root `.env` through `@nestjs/config`, and migration scripts load it through Node's `--env-file-if-exists` flag. Both use process environment values in preference to values in the file. Core reads `DATABASE_URL` when present, otherwise `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_HOST`, and `POSTGRES_PORT`. In a container, Compose sets the host to `postgres`. The default Core port is 3001; set `$env:PORT` in PowerShell to change the local app port. `CORE_PORT` changes only the published Docker port.

Run migrations again after adding new migration files. TypeORM records applied migrations in PostgreSQL and skips them on subsequent runs. `npm run migration:show --workspace core` lists their status. `npm run migration:revert --workspace core` reverts the latest migration; use it only when you intend to undo that database change.

After changing entity classes, build Core and generate a new migration with `npm run migration:generate --workspace core -- src/database/migrations/NameOfChange`. Review the generated file before running it. The initial schema-only migration was written with TypeORM's migration API because there were no entity classes to compare yet.

For the containerized Core API, build and start the stack, then apply the migration inside the Core container:

```powershell
docker compose up -d --build postgres core
docker compose exec core npm run migration:run --workspace core
```

## Checks

From the repository root:

```powershell
npm run lint
npm run typecheck
npm run build
npm test
```

To run the HTTP and PostgreSQL integration tests, start PostgreSQL and apply migrations first, then run:

```powershell
npm run test:e2e --workspace core
```
