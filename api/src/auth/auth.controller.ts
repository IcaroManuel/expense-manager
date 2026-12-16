import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { type CookieOptions, type Response } from 'express';
import { type User } from '@prisma/client';
import { AuthService } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

const isProd = process.env.NODE_ENV === 'production';

function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
}

function profile({ id, email, name, picture }: User) {
  return { id, email, name, picture };
}

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(
    @Body('email') email: unknown,
    @Body('password') password: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authenticate(
      await this.authService.login(email, password),
      response,
    );
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(
    @Body('email') email: unknown,
    @Body('name') name: unknown,
    @Body('password') password: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authenticate(
      await this.authService.registerUser(email, name, password),
      response,
    );
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('set-initial-password')
  @HttpCode(200)
  async setInitialPassword(
    @Body('token') token: unknown,
    @Body('password') password: unknown,
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authenticate(
      await this.authService.setInitialPassword(token, password),
      response,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: { id: string }) {
    return profile(await this.authService.findUser(user.id));
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie('session_token', sessionCookieOptions());
    return { ok: true };
  }

  private authenticate(user: User, response: Response) {
    const token = this.authService.signToken(user);
    response.cookie('session_token', token, {
      ...sessionCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return { ...profile(user), token };
  }
}
