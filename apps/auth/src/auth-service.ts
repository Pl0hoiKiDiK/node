import { compare, hash, truncates } from "bcryptjs";
import type { AuthConfig } from "./config";
import { HttpError } from "./http-error";
import { GoogleOAuthService } from "./google-oauth.service";
import { RedisAuthRepository } from "./redis-auth-repository";
import { TokenService, type TokenPair } from "./token-service";
import {
  UserRepository,
  type LocalRegistration,
  type ProfileInput,
} from "./user-repository";

export interface RequestContext {
  ipAddress: string;
  userAgent: string;
}

export class AuthService {
  readonly tokens: TokenService;
  readonly google: GoogleOAuthService;

  constructor(
    readonly config: AuthConfig,
    readonly users: UserRepository,
    readonly sessions: RedisAuthRepository,
  ) {
    this.tokens = new TokenService(config, sessions, users);
    this.google = new GoogleOAuthService(config, sessions, users, this.tokens);
  }

  async register(
    input: LocalRegistration & { password: string },
    context: RequestContext,
  ): Promise<TokenPair> {
    if (truncates(input.password)) {
      throw new HttpError(
        400,
        "validation_error",
        "Password must be at most 72 UTF-8 bytes",
      );
    }
    const passwordHash = await hash(input.password, 12);
    const userId = await this.users.registerLocal(input, passwordHash);
    return this.tokens.issue(userId, context.ipAddress, context.userAgent);
  }

  async login(
    email: string,
    password: string,
    context: RequestContext,
  ): Promise<TokenPair> {
    const account = await this.users.findLocalAccount(email);
    if (
      !account ||
      account.disabled ||
      !(await compare(password, account.passwordHash))
    ) {
      throw new HttpError(401, "unauthorized", "Invalid email or password");
    }
    await this.users.markLogin(account.userId);
    return this.tokens.issue(
      account.userId,
      context.ipAddress,
      context.userAgent,
    );
  }

  async completeProfile(userId: string, input: ProfileInput): Promise<void> {
    await this.users.completeProfile(userId, input);
  }
}
