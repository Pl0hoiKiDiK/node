import { HttpError } from "./http-error";
import type { LocalRegistration, ProfileInput } from "./user-repository";

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "validation_error", "Expected a JSON object");
  }
  return value as Record<string, unknown>;
}

function string(value: unknown, name: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new HttpError(
      400,
      "validation_error",
      `${name} is required and must be at most ${maxLength} characters`,
    );
  }
  return value.trim();
}

function email(value: unknown): string {
  const result = string(value, "email", 255).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) {
    throw new HttpError(400, "validation_error", "Invalid email");
  }
  return result;
}

export function parseProfile(value: unknown): ProfileInput {
  const body = object(value);
  const username = string(body.username, "username", 50);
  if (!/^[A-Za-z0-9_]{3,50}$/.test(username)) {
    throw new HttpError(
      400,
      "validation_error",
      "Username must use 3-50 letters, digits, or underscores",
    );
  }
  const birthday = string(body.birthday, "birthday", 10);
  const date = new Date(`${birthday}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(birthday) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== birthday ||
    date.getTime() > Date.now()
  ) {
    throw new HttpError(
      400,
      "validation_error",
      "Birthday must be a valid past date (YYYY-MM-DD)",
    );
  }
  let avatarUrl: string | undefined;
  if (body.avatarUrl !== undefined) {
    avatarUrl = string(body.avatarUrl, "avatarUrl", 500);
    try {
      const url = new URL(avatarUrl);
      if (!["http:", "https:"].includes(url.protocol))
        throw new Error("Invalid protocol");
    } catch {
      throw new HttpError(
        400,
        "validation_error",
        "avatarUrl must be an HTTP or HTTPS URL",
      );
    }
  }
  return {
    username,
    displayName: string(body.displayName, "displayName", 100),
    birthday,
    avatarUrl,
  };
}

export function parseRegistration(
  value: unknown,
): LocalRegistration & { password: string } {
  const body = object(value);
  const password = body.password;
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new HttpError(
      400,
      "validation_error",
      "Password must be at least 8 characters and at most 72 UTF-8 bytes",
    );
  }
  return { ...parseProfile(body), email: email(body.email), password };
}

export function parseLogin(value: unknown): {
  email: string;
  password: string;
} {
  const body = object(value);
  if (
    typeof body.password !== 'string' ||
    body.password.length === 0 ||
    Buffer.byteLength(body.password, 'utf8') > 72
  ) {
    throw new HttpError(400, 'validation_error', 'Invalid password');
  }
  return {
    email: email(body.email),
    password: body.password,
  };
}

export function parseToken(value: unknown, name: string): string {
  return string(value, name, 4096);
}
