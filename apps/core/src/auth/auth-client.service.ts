import {
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
  refreshExpiresIn: number;
  profileComplete: boolean;
  profileId: string | null;
}

export interface AuthenticatedUser {
  userId: string;
  tokenId: string;
  expiresAt: number;
  profileComplete: boolean;
  profileId: string | null;
}

@Injectable()
export class AuthClientService {
  private readonly baseUrl =
    process.env.AUTH_SERVICE_URL || 'http://localhost:3002';

  async get<T>(path: string): Promise<T> {
    const secret = process.env.AUTH_INTERNAL_SECRET;
    if (!secret || secret.startsWith('replace-with-')) {
      throw new ServiceUnavailableException(
        'Auth service credentials are not configured',
      );
    }
    try {
      const response = await fetch(`${this.baseUrl}/internal/auth/${path}`, {
        headers: { 'x-internal-secret': secret },
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok)
        throw new HttpException('OAuth is unavailable', response.status);
      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException('Auth service is unavailable');
    }
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    const secret = process.env.AUTH_INTERNAL_SECRET;
    if (!secret || secret.startsWith('replace-with-')) {
      throw new ServiceUnavailableException(
        'Auth service credentials are not configured',
      );
    }
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/internal/auth/${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-secret': secret,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new ServiceUnavailableException('Auth service is unavailable');
    }
    if (!response.ok) {
      let message = 'Authentication request failed';
      try {
        const error = (await response.json()) as { message?: string };
        if (typeof error.message === 'string') message = error.message;
      } catch {
        // Keep a generic message if the internal service did not return JSON.
      }
      throw new HttpException(message, response.status);
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }
}
