import { createHash, randomBytes } from "node:crypto";
import type { AuthConfig } from "./config";
import { HttpError } from "./http-error";
import { RedisAuthRepository } from "./redis-auth-repository";
import { TokenService, type TokenPair } from "./token-service";
import { UserRepository } from "./user-repository";

interface GoogleTokens {
  access_token?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
}

export class GoogleOAuthService {
  constructor(
    private readonly config: AuthConfig,
    private readonly sessions: RedisAuthRepository,
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  async initiate(): Promise<string> {
    const google = this.config.google;
    if (!google)
      throw new HttpError(
        503,
        "oauth_unavailable",
        "Google OAuth is not configured",
      );
    const state = randomBytes(24).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    await this.sessions.storeOAuthState(state, verifier, 600);
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: google.clientId,
      redirect_uri: google.callbackUrl,
      response_type: "code",
      scope: "openid email profile",
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    }).toString();
    return url.toString();
  }

  async exchange(
    code: string,
    state: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<TokenPair> {
    const google = this.config.google;
    if (!google)
      throw new HttpError(
        503,
        "oauth_unavailable",
        "Google OAuth is not configured",
      );
    const verifier = await this.sessions.consumeOAuthState(state);
    if (!verifier)
      throw new HttpError(
        401,
        "oauth_invalid_state",
        "OAuth state is invalid or expired",
      );

    let tokenResponse: Response;
    try {
      tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: google.clientId,
          client_secret: google.clientSecret,
          redirect_uri: google.callbackUrl,
          grant_type: "authorization_code",
          code_verifier: verifier,
        }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new HttpError(
        502,
        "oauth_provider_error",
        "Google token exchange failed",
      );
    }
    if (!tokenResponse.ok) {
      throw new HttpError(
        401,
        "oauth_provider_error",
        "Google rejected the authorization code",
      );
    }
    const googleTokens = (await tokenResponse.json()) as GoogleTokens;
    if (!googleTokens.access_token) {
      throw new HttpError(
        502,
        "oauth_provider_error",
        "Google did not return an access token",
      );
    }

    let profileResponse: Response;
    try {
      profileResponse = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        {
          headers: { authorization: `Bearer ${googleTokens.access_token}` },
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new HttpError(
        502,
        "oauth_provider_error",
        "Google user info request failed",
      );
    }
    if (!profileResponse.ok) {
      throw new HttpError(
        502,
        "oauth_provider_error",
        "Google user info request failed",
      );
    }
    const profile = (await profileResponse.json()) as GoogleUserInfo;
    if (!profile.sub || !profile.email || profile.email_verified !== true) {
      throw new HttpError(
        401,
        "oauth_provider_error",
        "Google account has no verified email",
      );
    }
    const email = profile.email.toLowerCase();
    const existingUserId = await this.users.findGoogleAccount(
      profile.sub,
      email,
    );
    const userId =
      existingUserId ?? (await this.users.registerGoogle(profile.sub, email));
    if (!(await this.users.isUserActive(userId))) {
      throw new HttpError(401, "unauthorized", "User is disabled");
    }
    await this.users.markLogin(userId);
    return this.tokens.issue(userId, ipAddress, userAgent);
  }
}
