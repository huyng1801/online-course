import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { JwtRefreshGuard } from '../common/guards/jwt-refresh.guard';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';

import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import {
  buildRefreshTokenCookieOptions,
  extractRefreshTokenFromRequest,
  REFRESH_TOKEN_COOKIE_NAME,
} from './refresh-token-cookie';
import { JwtRefreshContext } from './strategies/jwt-refresh.strategy';
import { UsersService } from '../users/users.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto);
    this.setRefreshTokenCookie(res, result.tokens.refreshToken);
    const tokens = {
      accessToken: result.tokens.accessToken,
      expiresIn: result.tokens.expiresIn,
    };
    return { data: { user: result.user, tokens }, message: 'Đăng ký tài khoản thành công' };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    this.setRefreshTokenCookie(res, result.tokens.refreshToken);
    const tokens = {
      accessToken: result.tokens.accessToken,
      expiresIn: result.tokens.expiresIn,
    };
    return { data: { user: result.user, tokens }, message: 'Đăng nhập thành công' };
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @CurrentUser() ctx: JwtRefreshContext,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.refresh(ctx, ctx.refreshToken);
    this.setRefreshTokenCookie(res, tokens.refreshToken);
    const publicTokens = {
      accessToken: tokens.accessToken,
      expiresIn: tokens.expiresIn,
    };
    return { data: { tokens: publicTokens }, message: 'Làm mới token thành công' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async profile(@CurrentUser() user: AuthenticatedUser) {
    const me = await this.usersService.getById(user.id);
    return { data: UsersService.sanitize(me), message: 'Hồ sơ người dùng hiện tại' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body() body: { refreshToken?: string },
  ) {
    const cookieRefreshToken = extractRefreshTokenFromRequest(req);
    await this.authService.logout(user.id, body?.refreshToken ?? cookieRefreshToken ?? undefined);
    this.clearRefreshTokenCookie(res);
    return { data: null, message: 'Đã đăng xuất' };
  }

  private setRefreshTokenCookie(res: Response, refreshToken: string) {
    res.cookie(
      REFRESH_TOKEN_COOKIE_NAME,
      refreshToken,
      buildRefreshTokenCookieOptions(this.config),
    );
  }

  private clearRefreshTokenCookie(res: Response) {
    const options = buildRefreshTokenCookieOptions(this.config);
    const { expires: _expires, maxAge: _maxAge, ...clearOptions } = options;
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, clearOptions);
  }
}


