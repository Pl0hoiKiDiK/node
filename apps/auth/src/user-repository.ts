import { randomBytes, randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { Pool, type PoolClient } from "pg";
import type { AuthConfig } from "./config";
import { HttpError } from "./http-error";

export interface ProfileInput {
  username: string;
  displayName: string;
  birthday: string;
  avatarUrl?: string;
}

export interface LocalRegistration extends ProfileInput {
  email: string;
}

export interface AccountRecord {
  userId: string;
  passwordHash: string;
  disabled: boolean;
}

function conflict(error: unknown): never {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  ) {
    throw new HttpError(409, "conflict", "Email or username already exists");
  }
  throw error;
}

export class UserRepository {
  readonly pool: Pool;

  constructor(config: AuthConfig) {
    this.pool = new Pool(
      config.databaseUrl
        ? { connectionString: config.databaseUrl }
        : config.database,
    );
  }

  async findLocalAccount(email: string): Promise<AccountRecord | null> {
    const result = await this.pool.query<{
      user_id: string;
      password_hash: string;
      disabled: boolean;
    }>(
      `SELECT a.user_id, a.password_hash, u.disabled
       FROM auth.accounts a JOIN auth.users u ON u.id = a.user_id
       WHERE a.email = $1 AND a.provider = 'local'`,
      [email],
    );
    const row = result.rows[0];
    return row
      ? {
          userId: row.user_id,
          passwordHash: row.password_hash,
          disabled: row.disabled,
        }
      : null;
  }

  async isUserActive(userId: string): Promise<boolean> {
    const result = await this.pool.query(
      "SELECT 1 FROM auth.users WHERE id = $1 AND disabled = false",
      [userId],
    );
    return result.rowCount === 1;
  }

  async hasProfile(userId: string): Promise<boolean> {
    return (await this.findProfileId(userId)) !== null;
  }

  async findProfileId(userId: string): Promise<string | null> {
    const result = await this.pool.query<{ id: string }>(
      "SELECT id FROM main.profiles WHERE user_id = $1 AND deleted = false ORDER BY created_at LIMIT 1",
      [userId],
    );
    return result.rows[0]?.id ?? null;
  }

  async registerLocal(
    input: LocalRegistration,
    passwordHash: string,
  ): Promise<string> {
    const client = await this.pool.connect();
    const userId = randomUUID();
    try {
      await client.query("BEGIN");
      await this.insertUser(client, userId);
      await client.query(
        `INSERT INTO auth.accounts
         (id, user_id, email, password_hash, provider, created_by)
         VALUES ($1, $2, $3, $4, 'local', $2)`,
        [randomUUID(), userId, input.email, passwordHash],
      );
      await this.insertProfile(client, userId, input);
      await client.query("COMMIT");
      return userId;
    } catch (error) {
      await client.query("ROLLBACK");
      conflict(error);
    } finally {
      client.release();
    }
  }

  async findGoogleAccount(
    providerId: string,
    email: string,
  ): Promise<string | null> {
    const identity = await this.pool.query<{ user_id: string }>(
      "SELECT user_id FROM auth.accounts WHERE provider = 'google' AND provider_id = $1",
      [providerId],
    );
    if (identity.rows[0]) return identity.rows[0].user_id;
    const result = await this.pool.query<{ user_id: string }>(
      "SELECT user_id FROM auth.accounts WHERE email = $1",
      [email],
    );
    const row = result.rows[0];
    if (!row) return null;
    throw new HttpError(
      409,
      "conflict",
      "Email is registered with another account",
    );
  }

  async registerGoogle(providerId: string, email: string): Promise<string> {
    const unusablePasswordHash = await hash(randomBytes(32).toString("hex"), 12);
    const client = await this.pool.connect();
    const userId = randomUUID();
    try {
      await client.query("BEGIN");
      await this.insertUser(client, userId);
      await client.query(
        `INSERT INTO auth.accounts
         (id, user_id, email, password_hash, provider, provider_id, created_by)
         VALUES ($1, $2, $3, $4, 'google', $5, $2)`,
        [
          randomUUID(),
          userId,
          email,
          unusablePasswordHash,
          providerId,
        ],
      );
      await client.query("COMMIT");
      return userId;
    } catch (error) {
      await client.query("ROLLBACK");
      conflict(error);
    } finally {
      client.release();
    }
  }

  async completeProfile(userId: string, profile: ProfileInput): Promise<void> {
    if (await this.hasProfile(userId)) {
      throw new HttpError(409, "conflict", "Profile already exists");
    }
    try {
      await this.insertProfile(this.pool, userId, profile);
    } catch (error) {
      conflict(error);
    }
  }

  async markLogin(userId: string): Promise<void> {
    await this.pool.query(
      "UPDATE auth.accounts SET last_login_at = NOW() WHERE user_id = $1",
      [userId],
    );
  }

  private async insertUser(client: PoolClient, userId: string): Promise<void> {
    await client.query(
      `INSERT INTO auth.users (id, role, disabled) VALUES ($1, 'User', false)`,
      [userId],
    );
  }

  private async insertProfile(
    client: Pick<PoolClient, "query">,
    userId: string,
    input: ProfileInput,
  ): Promise<void> {
    await client.query(
      `INSERT INTO main.profiles
       (id, user_id, username, display_name, birthday, avatar_url, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $2)`,
      [
        randomUUID(),
        userId,
        input.username,
        input.displayName,
        input.birthday,
        input.avatarUrl ?? null,
      ],
    );
  }
}
