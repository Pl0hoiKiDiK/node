import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  AuthClientService,
  type AuthenticatedUser,
} from './auth-client.service';

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly authClient: AuthClientService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const bearer = request.header('authorization');
    const token = bearer?.startsWith('Bearer ')
      ? bearer.slice(7)
      : (request.cookies?.access_token as string | undefined);
    if (!token) throw new UnauthorizedException('Access token required');
    request.authUser = await this.authClient.post<AuthenticatedUser>(
      'validate',
      { accessToken: token },
    );
    return true;
  }
}
