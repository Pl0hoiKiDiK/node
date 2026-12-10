const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, randomUUID } = require("node:crypto");
const { AuthService } = require("../dist/auth-service.js");
const { createApp } = require("../dist/app.js");
const { RedisAuthRepository } = require("../dist/redis-auth-repository.js");
const { UserRepository } = require("../dist/user-repository.js");

test("email login, Redis sessions, revocation, and Google onboarding", async () => {
  const config = {
    port: 3002,
    databaseUrl: process.env.DATABASE_URL || undefined,
    database: {
      host: process.env.POSTGRES_HOST || "localhost",
      port: Number(process.env.POSTGRES_PORT || 5432),
      user: process.env.POSTGRES_USER || "innogram",
      password: process.env.POSTGRES_PASSWORD || "change-me",
      database: process.env.POSTGRES_DB || "innogram",
    },
    redis: {
      host: process.env.REDIS_HOST || "localhost",
      port: Number(process.env.REDIS_PORT || 6379),
    },
    jwtSecret: randomBytes(32).toString("hex"),
    internalSecret: randomBytes(32).toString("hex"),
    accessSeconds: 900,
    refreshSeconds: 3600,
    clientUrl: "http://localhost:3000",
    google: {
      clientId: "test-google-client",
      clientSecret: "test-google-secret",
      callbackUrl: "http://localhost:3001/auth/google/callback",
    },
  };
  const users = new UserRepository(config);
  const sessions = new RedisAuthRepository(config);
  const service = new AuthService(config, users, sessions);
  const app = createApp(service);
  let server;
  const createdUserIds = [];
  const refreshTokens = [];
  const originalFetch = global.fetch;
  try {
    await users.pool.query("SELECT 1");
    await sessions.redis.ping();
    server = await new Promise((resolve) => {
      const listening = app.listen(0, "127.0.0.1", () => resolve(listening));
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const post = async (path, body, authenticated = true) => {
      const response = await originalFetch(`${origin}${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(authenticated
            ? { "x-internal-secret": config.internalSecret }
            : {}),
        },
        body: JSON.stringify(body),
      });
      return {
        status: response.status,
        body: response.status === 204 ? null : await response.json(),
      };
    };

    assert.equal((await originalFetch(`${origin}/health`)).status, 200);
    assert.equal((await post("/internal/auth/login", {}, false)).status, 401);
    const suffix = randomUUID().replaceAll("-", "").slice(0, 16);
    const email = `test_${suffix}@example.com`;
    const password = "TestPassword123!";
    const registered = await post("/internal/auth/register", {
      email,
      password,
      username: `test_${suffix}`,
      displayName: "Test User",
      birthday: "2000-01-01",
    });
    assert.equal(registered.status, 201);
    assert.equal(registered.body.profileComplete, true);
    refreshTokens.push(registered.body.refreshToken);
    const validated = await post("/internal/auth/validate", {
      accessToken: registered.body.accessToken,
    });
    assert.equal(validated.status, 200);
    createdUserIds.push(validated.body.userId);
    const account = await users.pool.query(
      "SELECT password_hash FROM auth.accounts WHERE email = $1",
      [email],
    );
    assert.notEqual(account.rows[0].password_hash, password);
    assert.ok(account.rows[0].password_hash.startsWith("$2"));
    assert.equal(
      (
        await post("/internal/auth/login", {
          email,
          password: "wrong-password",
        })
      ).status,
      401,
    );

    const loggedIn = await post("/internal/auth/login", { email, password });
    assert.equal(loggedIn.status, 200);
    refreshTokens.push(loggedIn.body.refreshToken);
    const refreshed = await post("/internal/auth/refresh", {
      refreshToken: loggedIn.body.refreshToken,
    });
    assert.equal(refreshed.status, 200);
    refreshTokens.push(refreshed.body.refreshToken);
    assert.equal(
      (
        await post("/internal/auth/refresh", {
          refreshToken: loggedIn.body.refreshToken,
        })
      ).status,
      401,
    );
    assert.equal(
      (
        await post("/internal/auth/logout", {
          refreshToken: refreshed.body.refreshToken,
          accessToken: refreshed.body.accessToken,
        })
      ).status,
      204,
    );
    assert.equal(
      (
        await post("/internal/auth/validate", {
          accessToken: refreshed.body.accessToken,
        })
      ).status,
      401,
    );

    const redirect = await service.google.initiate();
    const state = new URL(redirect).searchParams.get("state");
    assert.ok(state);
    assert.equal(
      new URL(redirect).searchParams.get("redirect_uri"),
      config.google.callbackUrl,
    );
    const googleEmail = `google_${suffix}@example.com`;
    global.fetch = async (url) => {
      if (String(url) === "https://oauth2.googleapis.com/token") {
        return new Response(
          JSON.stringify({ access_token: "fake-google-token" }),
          { status: 200 },
        );
      }
      if (String(url) === "https://openidconnect.googleapis.com/v1/userinfo") {
        return new Response(
          JSON.stringify({
            sub: `google-${suffix}`,
            email: googleEmail,
            email_verified: true,
          }),
          { status: 200 },
        );
      }
      return originalFetch(url);
    };
    const googleLogin = await post("/internal/auth/oauth/exchange-code", {
      code: "test-code",
      state,
    });
    assert.equal(googleLogin.status, 200);
    assert.equal(googleLogin.body.profileComplete, false);
    refreshTokens.push(googleLogin.body.refreshToken);
    const googleClaims = await post("/internal/auth/validate", {
      accessToken: googleLogin.body.accessToken,
    });
    createdUserIds.push(googleClaims.body.userId);
    assert.equal(
      (
        await post("/internal/auth/oauth/exchange-code", {
          code: "test-code",
          state,
        })
      ).status,
      401,
    );
    assert.equal(
      (
        await post("/internal/auth/complete-profile", {
          accessToken: googleLogin.body.accessToken,
          profile: {
            username: `google_${suffix}`,
            displayName: "Google User",
            birthday: "2001-02-03",
          },
        })
      ).status,
      204,
    );
    const completed = await post("/internal/auth/validate", {
      accessToken: googleLogin.body.accessToken,
    });
    assert.equal(completed.body.profileComplete, true);
    assert.ok(completed.body.profileId);
    const secondRedirect = await service.google.initiate();
    const secondState = new URL(secondRedirect).searchParams.get("state");
    const existingGoogleLogin = await post("/internal/auth/oauth/exchange-code", {
      code: "second-test-code",
      state: secondState,
    });
    assert.equal(existingGoogleLogin.status, 200);
    assert.equal(existingGoogleLogin.body.profileComplete, true);
    assert.equal(existingGoogleLogin.body.profileId, completed.body.profileId);
    refreshTokens.push(existingGoogleLogin.body.refreshToken);
    const existingClaims = await post("/internal/auth/validate", {
      accessToken: existingGoogleLogin.body.accessToken,
    });
    assert.equal(existingClaims.body.userId, googleClaims.body.userId);
  } finally {
    global.fetch = originalFetch;
    if (server) await new Promise((resolve) => server.close(resolve));
    for (const userId of createdUserIds) {
      await users.pool.query("DELETE FROM main.profiles WHERE user_id = $1", [
        userId,
      ]);
      await users.pool.query("DELETE FROM auth.accounts WHERE user_id = $1", [
        userId,
      ]);
      await users.pool.query("DELETE FROM auth.users WHERE id = $1", [userId]);
    }
    if (refreshTokens.length) {
      await sessions.redis.del(
        ...refreshTokens.flatMap((token) => [
          `refresh_tokens:${token}`,
          `blacklist:refresh:${token}`,
        ]),
      );
    }
    await Promise.all([users.pool.end(), sessions.redis.quit()]);
  }
});
