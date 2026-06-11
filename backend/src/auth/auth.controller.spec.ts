import type { User } from '@prisma/client';

import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { UsersService } from '../users/users.service';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let usersService: jest.Mocked<Pick<UsersService, 'getById'>>;

  beforeEach(() => {
    usersService = {
      getById: jest.fn(),
    };
    controller = new AuthController(
      {} as AuthService,
      usersService as unknown as UsersService,
    );
  });

  it('returns the sanitized profile for the current user', async () => {
    const user: User = {
      id: 'user_1',
      email: 'learner@example.com',
      passwordHash: 'hashed',
      fullName: 'Nguyen Van A',
      role: 'LEARNER',
      isActive: true,
      isInstructorVerified: false,
      autoApproveCourses: false,
      instructorVerificationNote: null,
      instructorVerifiedAt: null,
      instructorVerifiedById: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    };

    usersService.getById.mockResolvedValue(user);

    const result = await controller.profile({ id: user.id } as AuthenticatedUser);

    expect(usersService.getById).toHaveBeenCalledWith(user.id);
    expect(result).toEqual({
      data: {
        id: 'user_1',
        email: 'learner@example.com',
        fullName: 'Nguyen Van A',
        role: 'LEARNER',
        isActive: true,
        isInstructorVerified: false,
        autoApproveCourses: false,
        instructorVerificationNote: null,
        instructorVerifiedAt: null,
        instructorVerifiedById: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      },
      message: 'Hồ sơ người dùng hiện tại',
    });
  });
});
