# Authentication microservice

This Express service owns email/password and Google sign-in, access-token validation, refresh sessions, and logout. Clients call the Core API on port 3001; Core calls this service through `/internal/auth/*` with `AUTH_INTERNAL_SECRET`.

## Storage

- PostgreSQL `auth.users`, `auth.accounts`, and `main.profiles` hold accounts and profiles. Email registration inserts all three in one transaction. Passwords are stored as bcrypt hashes.
- Redis keys `refresh_tokens:{id}` hold refresh sessions with an expiry. Rotation consumes the old session. Redis also holds token blacklists and one-time Google OAuth state.
- Access tokens are short-lived signed JWTs. Refresh tokens are random opaque values in HttpOnly cookies set by Core.

## Setup

From the repository root, copy `.env.example` to `.env` if needed. Replace `JWT_SECRET` and `AUTH_INTERNAL_SECRET` with two different random values of at least 32 characters. Do not commit `.env`. For a local random value, run this command twice and paste each result into a different field:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Then start PostgreSQL and Redis, apply the Core migrations, build the workspaces, and start Auth and Core:

```powershell
docker compose up -d postgres redis
npm ci
npm run build --workspace @innogram/shared
npm run build --workspace core
npm run migration:run --workspace core
npm run build --workspace auth
npm run dev --workspace auth
```

Start Core in a second terminal with `npm run dev --workspace core`. Both services read the root `.env` locally. In Docker, Compose passes the settings directly. The Auth service verifies its PostgreSQL and Redis connections before listening.

For Google sign-in, create a Google OAuth web application and set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` in `.env`. The authorized redirect URI must exactly match the callback URL, which defaults to `http://localhost:3001/auth/google/callback`. Without valid Google credentials, the email/password flow works and the Google initiation endpoint returns 503.

## HTTP flow

| Public Core route | Purpose |
| --- | --- |
| `POST /auth/signup` | Create user, account, and profile; set cookies |
| `POST /auth/login` | Verify password; set cookies |
| `POST /auth/refresh` | Rotate refresh session and cookies |
| `POST /auth/logout` | Revoke tokens and clear cookies |
| `GET /auth/me` | Return the authenticated user ID and profile status |
| `GET /auth/login/google` | Redirect to Google |
| `GET /auth/google/callback` | Exchange Google's code and set cookies |
| `POST /auth/complete-profile` | Supply username, display name, and birthday after first Google sign-in |

Google does not guarantee a birthday. A first-time Google account therefore starts without a profile and is sent to the client with `auth=profile-required`. The client must call `/auth/complete-profile` with the required fields before creating posts. Existing Google accounts with a completed profile return `auth=success`. The client UI for this flow belongs to a later PR.

Only Core should call `/internal/auth/*`. Requests without the shared internal secret receive 401. Core uses the access cookie or a Bearer token to validate protected routes. Use `COOKIE_SECURE=true` when serving over HTTPS; local HTTP uses `false`. Cookies are HttpOnly and SameSite=Lax.

## Checks

```powershell
npm run lint --workspace auth
npm run typecheck --workspace auth
npm run build --workspace auth
npm run test:integration --workspace auth
```

The integration test requires PostgreSQL and Redis with the Core migrations applied. It uses test-only secrets and mock Google responses; a real Google sign-in requires valid Google credentials and a browser check.
