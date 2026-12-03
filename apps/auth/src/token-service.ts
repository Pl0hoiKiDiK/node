import { randomBytes, randomUUID } from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { AuthConfig } from "./config";
import { HttpError } from "./http-error";
import { RedisAuthRepository, type AuthSession } from "./redis-auth-repository";
import { UserRepository } from "./user-repository";

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
  refreshExpiresIn: number;
  profileComplete: boolean;
  profileId: string | null;
}

export interface ValidatedToken {
  userId: string;
  tokenId: string;
  expiresAt: number;
  profileComplete: boolean;
  profileId: string | null;
}

export class TokenService {
  constructor(
    private readonly config: AuthConfig,
    private readonly sessions: RedisAuthRepository,
    private readonly users: UserRepository,
  ) {}

  async issue(
    userId: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<TokenPair> {
    const accessTokenId = randomUUID();
    const refreshToken = randomBytes(32).toString("base64url");
    const accessToken = jwt.sign({}, this.config.jwtSecret, {
      algorithm: "HS256",
      expiresIn: this.config.accessSeconds,
      issuer: "innogram-auth",
      audience: "innogram-core",
      subject: userId,
      jwtid: accessTokenId,
    });
    const session: AuthSession = {
      userId,
      ipAddress,
      userAgent,
      expiresAt: new Date(
        Date.now() + this.config.refreshSeconds * 1000,
      ).toISOString(),
    };
    await this.sessions.storeSession(
      refreshToken,
      session,
      this.config.refreshSeconds,
    );
    const profileId = await this.users.findProfileId(userId);
    return {
      accessToken,
      refreshToken,
      accessExpiresIn: this.config.accessSeconds,
      refreshExpiresIn: this.config.refreshSeconds,
      profileComplete: profileId !== null,
      profileId,
    };
  }

  async validate(accessToken: string): Promise<ValidatedToken> {
    let payload: JwtPayload;
    try {
      const decoded = jwt.verify(accessToken, this.config.jwtSecret, {
        algorithms: ["HS256"],
        issuer: "innogram-auth",
        audience: "innogram-core",
      });
      if (typeof decoded === "string") throw new Error("Invalid token payload");
      payload = decoded;
    } catch {
      throw new HttpError(
        401,
        "unauthorized",
        "Invalid or expired access token",
      );
    }
    if (
      typeof payload.sub !== "string" ||
      typeof payload.jti !== "string" ||
      !payload.exp
    ) {
      throw new HttpError(401, "unauthorized", "Invalid access token payload");
    }
    if (await this.sessions.isBlacklisted("access", payload.jti)) {
      throw new HttpError(401, "unauthorized", "Access token has been revoked");
    }
    if (!(await this.users.isUserActive(payload.sub))) {
      throw new HttpError(401, "unauthorized", "User is disabled or missing");
    }
    const profileId = await this.users.findProfileId(payload.sub);
    return {
      userId: payload.sub,
      tokenId: payload.jti,
      expiresAt: payload.exp,
      profileComplete: profileId !== null,
      profileId,
    };
  }

  async refresh(
    refreshToken: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<TokenPair> {
    if (await this.sessions.isBlacklisted("refresh", refreshToken)) {
      throw new HttpError(
        401,
        "unauthorized",
        "Refresh token has been revoked",
      );
    }
    const session = await this.sessions.consumeSession(refreshToken);
    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      throw new HttpError(
        401,
        "unauthorized",
        "Invalid or expired refresh token",
      );
    }
    const remaining = Math.ceil(
      (new Date(session.expiresAt).getTime() - Date.now()) / 1000,
    );
    await this.sessions.blacklist("refresh", refreshToken, remaining);
    if (!(await this.users.isUserActive(session.userId))) {
      throw new HttpError(401, "unauthorized", "User is disabled or missing");
    }
    return this.issue(session.userId, ipAddress, userAgent);
  }

  async logout(refreshToken: string, accessToken?: string): Promise<void> {
    const session = await this.sessions.consumeSession(refreshToken);
    if (session) {
      const remaining = Math.ceil(
        (new Date(session.expiresAt).getTime() - Date.now()) / 1000,
      );
      await this.sessions.blacklist("refresh", refreshToken, remaining);
    }
    if (accessToken) {
      try {
        const valid = await this.validate(accessToken);
        if (session && valid.userId !== session.userId) {
          throw new HttpError(401, "unauthorized", "Token owners do not match");
        }
        await this.sessions.blacklist(
          "access",
          valid.tokenId,
          valid.expiresAt - Math.floor(Date.now() / 1000),
        );
      } catch (error) {
        if (
          error instanceof HttpError &&
          error.message === "Token owners do not match"
        ) {
          throw error;
        }
      }
    }
  }
}
