import {
  Body,
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AccessGuard, type AuthenticatedRequest } from './access.guard';
import { AuthClientService, type TokenPair } from './auth-client.service';
import { LoginDto } from './dto/login.dto';
import { SignUpDto } from './dto/signup.dto';
import { CompleteProfileDto } from './dto/complete-profile.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authClient: AuthClientService) {}

  private setCookies(response: Response, tokens: TokenPair): void {
    const secure = process.env.COOKIE_SECURE === 'true';
    const common = { httpOnly: true, secure, sameSite: 'lax' as const };
    response.cookie('access_token', tokens.accessToken, {
      ...common,
      path: '/',
      maxAge: tokens.accessExpiresIn * 1000,
    });
    response.cookie('refresh_token', tokens.refreshToken, {
      ...common,
      path: '/auth',
      maxAge: tokens.refreshExpiresIn * 1000,
    });
  }

  @Post('signup')
  @ApiOperation({ summary: 'Register with email and password' })
  async signup(
    @Body() body: SignUpDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ profileComplete: boolean; profileId: string | null }> {
    const tokens = await this.authClient.post<TokenPair>('register', {
      ...body,
      clientIp: request.ip ?? '',
      clientUserAgent: request.header('user-agent') ?? '',
    });
    this.setCookies(response, tokens);
    return { profileComplete: tokens.profileComplete, profileId: tokens.profileId };
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Log in with email and password' })
  async login(
    @Body() body: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ profileComplete: boolean; profileId: string | null }> {
    const tokens = await this.authClient.post<TokenPair>('login', {
      ...body,
      clientIp: request.ip ?? '',
      clientUserAgent: request.header('user-agent') ?? '',
    });
    this.setCookies(response, tokens);
    return { profileComplete: tokens.profileComplete, profileId: tokens.profileId };
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiCookieAuth('refresh_token')
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ profileComplete: boolean; profileId: string | null }> {
    const refreshToken = request.cookies?.refresh_token as string | undefined;
    if (!refreshToken)
      throw new UnauthorizedException('Refresh token required');
    const tokens = await this.authClient.post<TokenPair>('refresh', {
      refreshToken,
      clientIp: request.ip ?? '',
      clientUserAgent: request.header('user-agent') ?? '',
    });
    this.setCookies(response, tokens);
    return { profileComplete: tokens.profileComplete, profileId: tokens.profileId };
  }

  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth('refresh_token')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const refreshToken = request.cookies?.refresh_token as string | undefined;
    if (!refreshToken)
      throw new UnauthorizedException('Refresh token required');
    await this.authClient.post<void>('logout', {
      refreshToken,
      accessToken: request.cookies?.access_token as string | undefined,
    });
    response.clearCookie('access_token', { path: '/' });
    response.clearCookie('refresh_token', { path: '/auth' });
  }

  @Get('me')
  @UseGuards(AccessGuard)
  @ApiCookieAuth('access_token')
  me(@Req() request: AuthenticatedRequest): {
    userId: string;
    profileComplete: boolean;
    profileId: string | null;
  } {
    return {
      userId: request.authUser!.userId,
      profileComplete: request.authUser!.profileComplete,
      profileId: request.authUser!.profileId,
    };
  }

  @Get('login/google')
  async googleLogin(@Res() response: Response): Promise<void> {
    const result = await this.authClient.get<{ redirectUrl: string }>(
      'oauth/initiate',
    );
    let url: URL;
    try {
      url = new URL(result.redirectUrl);
    } catch {
      throw new BadRequestException('Invalid Google authorization URL');
    }
    const state = url.searchParams.get('state');
    if (url.origin !== 'https://accounts.google.com' || !state) {
      throw new BadRequestException('Invalid Google authorization URL');
    }
    response.cookie('google_oauth_state', state, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === 'true',
      sameSite: 'lax',
      path: '/auth/google/callback',
      maxAge: 600_000,
    });
    response.redirect(result.redirectUrl);
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    if (!code || !state)
      throw new BadRequestException('Google authorization was not completed');
    const expectedState = request.cookies?.google_oauth_state as string | undefined;
    response.clearCookie('google_oauth_state', { path: '/auth/google/callback' });
    if (!expectedState || expectedState !== state)
      throw new BadRequestException('Invalid Google authorization state');
    const tokens = await this.authClient.post<TokenPair>(
      'oauth/exchange-code',
      {
        code,
        state,
        clientIp: request.ip ?? '',
        clientUserAgent: request.header('user-agent') ?? '',
      },
    );
    this.setCookies(response, tokens);
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    response.redirect(
      `${clientUrl}/?auth=${tokens.profileComplete ? 'success' : 'profile-required'}`,
    );
  }

  @Post('complete-profile')
  @HttpCode(204)
  @UseGuards(AccessGuard)
  @ApiCookieAuth('access_token')
  async completeProfile(
    @Body() body: CompleteProfileDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    const bearer = request.header('authorization');
    const token = bearer?.startsWith('Bearer ')
      ? bearer.slice(7)
      : (request.cookies?.access_token as string | undefined);
    if (!token) throw new UnauthorizedException('Access token required');
    await this.authClient.post<void>('complete-profile', {
      accessToken: token,
      profile: body,
    });
  }
}
