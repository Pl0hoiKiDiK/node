import Redis from "ioredis";
import type { AuthConfig } from "./config";

export interface AuthSession {
  userId: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: string;
}

export class RedisAuthRepository {
  readonly redis: Redis;

  constructor(config: AuthConfig) {
    this.redis = new Redis({
      ...config.redis,
      maxRetriesPerRequest: 1,
      retryStrategy: (attempt) => Math.min(attempt * 200, 2000),
    });
    this.redis.on("error", (error: Error) =>
      console.error("Redis connection error:", error.message),
    );
  }

  storeSession(
    tokenId: string,
    session: AuthSession,
    ttlSeconds: number,
  ): Promise<"OK"> {
    return this.redis.set(
      `refresh_tokens:${tokenId}`,
      JSON.stringify(session),
      "EX",
      ttlSeconds,
    );
  }

  async consumeSession(tokenId: string): Promise<AuthSession | null> {
    const value = await this.redis.getdel(`refresh_tokens:${tokenId}`);
    return value ? (JSON.parse(value) as AuthSession) : null;
  }

  async blacklist(
    kind: "access" | "refresh",
    tokenId: string,
    ttlSeconds: number,
  ): Promise<void> {
    if (ttlSeconds > 0) {
      await this.redis.set(
        `blacklist:${kind}:${tokenId}`,
        "true",
        "EX",
        ttlSeconds,
      );
    }
  }

  async isBlacklisted(
    kind: "access" | "refresh",
    tokenId: string,
  ): Promise<boolean> {
    return (await this.redis.exists(`blacklist:${kind}:${tokenId}`)) === 1;
  }

  storeOAuthState(
    state: string,
    verifier: string,
    ttlSeconds: number,
  ): Promise<"OK"> {
    return this.redis.set(`oauth:state:${state}`, verifier, "EX", ttlSeconds);
  }

  consumeOAuthState(state: string): Promise<string | null> {
    return this.redis.getdel(`oauth:state:${state}`);
  }
}
