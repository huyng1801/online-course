import { UserRole } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  it('registers a learner, strips passwordHash, and stores a hashed refresh token', async () => {
    const usersService = {
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(async (data) => ({
        id: 'user_1',
        email: data.email,
        passwordHash: data.passwordHash,
        fullName: data.fullName,
        role: data.role,
        isActive: true,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      })),
    };
    const prisma = {
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 'refresh_1' }),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };
    const jwtService = {
      signAsync: jest.fn().mockImplementation(async (payload) => (
        payload.jti ? 'refresh-token' : 'access-token'
      )),
    };
    const config = {
      get: jest.fn().mockImplementation((key: string) => (
        key === 'auth.bcryptSaltRounds' ? 4 : undefined
      )),
      getOrThrow: jest.fn().mockImplementation((key: string) => {
        const values: Record<string, string> = {
          'auth.accessExpiresIn': '15m',
          'auth.refreshExpiresIn': '7d',
          'auth.accessSecret': 'access-secret',
          'auth.refreshSecret': 'refresh-secret',
        };
        return values[key];
      }),
    };

    const service = new AuthService(
      usersService as unknown as UsersService,
      prisma as unknown as PrismaService,
      jwtService as never,
      config as never,
    );

    const result = await service.register({
      email: 'Learner@Example.com',
      password: 'Password123!',
      fullName: 'Nguyen Van A',
    });

    expect(usersService.create).toHaveBeenCalledWith(expect.objectContaining({
      email: 'Learner@Example.com',
      fullName: 'Nguyen Van A',
      role: UserRole.LEARNER,
    }));
    expect(usersService.create.mock.calls[0][0].passwordHash).not.toBe('Password123!');
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.tokens).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      expiresIn: '15m',
    });
    expect(prisma.refreshToken.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'user_1',
        tokenHash: expect.not.stringContaining('refresh-token'),
      }),
    });
  });
});