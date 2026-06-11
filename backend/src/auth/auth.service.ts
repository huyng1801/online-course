import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User, UserRole } from '@prisma/client';
import { randomUUID } from 'crypto';

import { hashPassword, sha256Hex, verifyPassword } from '../common/utils/hash.util';
import { dateFromDuration } from '../common/utils/duration.util';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';

import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload, JwtRefreshPayload } from './interfaces/jwt-payload.interface';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email đã được đăng ký');
    }

    const rounds = this.config.get<number>('auth.bcryptSaltRounds') ?? 12;
    const passwordHash = await hashPassword(dto.password, rounds);

    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      fullName: dto.fullName,
      role: UserRole.LEARNER,
    });

    const tokens = await this.issueTokens(user);
    return { user: UsersService.sanitize(user), tokens };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Thông tin đăng nhập không hợp lệ');
    }

    const valid = await verifyPassword(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Thông tin đăng nhập không hợp lệ');
    }

    const tokens = await this.issueTokens(user);
    return { user: UsersService.sanitize(user), tokens };
  }

  /**
   * Rotates the refresh token: validates the presented one against its hashed
   * record, revokes it, then issues a fresh access + refresh pair.
   */
  async refresh(payload: JwtRefreshPayload, presentedToken: string): Promise<AuthTokens> {
    const tokenHash = sha256Hex(presentedToken);
    const record = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!record || record.userId !== payload.sub || record.revokedAt) {
      throw new UnauthorizedException('Refresh token không còn hợp lệ');
    }
    if (record.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token đã hết hạn');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Tài khoản người dùng đã bị vô hiệu hóa');
    }

    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(user);
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      const tokenHash = sha256Hex(refreshToken);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash, userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };

    const accessExpiresIn = this.config.getOrThrow<string>('auth.accessExpiresIn');
    const refreshExpiresIn = this.config.getOrThrow<string>('auth.refreshExpiresIn');

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.config.getOrThrow<string>('auth.accessSecret'),
      expiresIn: accessExpiresIn,
    });

    const jti = randomUUID();
    const refreshPayload: JwtRefreshPayload = { ...payload, jti };
    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.config.getOrThrow<string>('auth.refreshSecret'),
      expiresIn: refreshExpiresIn,
    });

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256Hex(refreshToken),
        expiresAt: dateFromDuration(refreshExpiresIn),
      },
    });

    // Best-effort cleanup of expired tokens for this user (cheap, indexed).
    await this.prisma.refreshToken
      .deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } })
      .catch((err) => this.logger.warn(`Failed to prune expired refresh tokens: ${String(err)}`));

    return { accessToken, refreshToken, expiresIn: accessExpiresIn };
  }
}

