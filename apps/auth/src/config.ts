type DurationUnit = "s" | "m" | "h" | "d";

const secondsByUnit: Record<DurationUnit, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
};

function requiredSecret(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 32 || value.startsWith("replace-with-")) {
    throw new Error(
      `${name} must be a unique secret of at least 32 characters`,
    );
  }
  return value;
}

function durationSeconds(value: string, name: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match)
    throw new Error(`${name} must use s, m, h, or d, for example 15m`);
  const seconds = Number(match[1]) * secondsByUnit[match[2] as DurationUnit];
  if (!Number.isSafeInteger(seconds) || seconds < 1) {
    throw new Error(`${name} must be a positive duration`);
  }
  return seconds;
}

function port(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`${name} must be a valid TCP port`);
  }
  return value;
}

export interface AuthConfig {
  port: number;
  databaseUrl?: string;
  database: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
  };
  redis: { host: string; port: number; password?: string };
  jwtSecret: string;
  internalSecret: string;
  accessSeconds: number;
  refreshSeconds: number;
  clientUrl: string;
  google: {
    clientId: string;
    clientSecret: string;
    callbackUrl: string;
  } | null;
}

export function loadConfig(): AuthConfig {
  const jwtSecret = requiredSecret("JWT_SECRET");
  const internalSecret = requiredSecret("AUTH_INTERNAL_SECRET");
  if (jwtSecret === internalSecret) {
    throw new Error("JWT_SECRET and AUTH_INTERNAL_SECRET must be different");
  }
  const databaseUrl = process.env.DATABASE_URL || undefined;
  const user = process.env.POSTGRES_USER ?? "";
  const password = process.env.POSTGRES_PASSWORD ?? "";
  const database = process.env.POSTGRES_DB ?? "";
  if (!databaseUrl && (!user || !password || !database)) {
    throw new Error(
      "Set DATABASE_URL or POSTGRES_USER, POSTGRES_PASSWORD, and POSTGRES_DB",
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  const google =
    clientId &&
    clientSecret &&
    !clientId.startsWith("replace-with-") &&
    !clientSecret.startsWith("replace-with-")
      ? {
          clientId,
          clientSecret,
          callbackUrl:
            process.env.GOOGLE_CALLBACK_URL ??
            "http://localhost:3001/auth/google/callback",
        }
      : null;

  return {
    port: port("PORT", 3002),
    databaseUrl,
    database: {
      host: process.env.POSTGRES_HOST ?? "localhost",
      port: port("POSTGRES_PORT", 5432),
      user,
      password,
      database,
    },
    redis: {
      host: process.env.REDIS_HOST ?? "localhost",
      port: port("REDIS_PORT", 6379),
      password: process.env.REDIS_PASSWORD || undefined,
    },
    jwtSecret,
    internalSecret,
    accessSeconds: durationSeconds(
      process.env.JWT_EXPIRES_IN ?? "15m",
      "JWT_EXPIRES_IN",
    ),
    refreshSeconds: durationSeconds(
      process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
      "JWT_REFRESH_EXPIRES_IN",
    ),
    clientUrl: process.env.CLIENT_URL ?? "http://localhost:3000",
    google,
  };
}
