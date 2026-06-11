import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, User, UserRole } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  }

  async getById(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }
    return user;
  }

  create(input: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data: { ...input, email: input.email.toLowerCase() } });
  }

  async list(params: {
    skip?: number;
    take?: number;
    role?: UserRole;
    search?: string;
  }): Promise<{ items: User[]; total: number }> {
    const { skip = 0, take = 20, role, search } = params;
    const where: Prisma.UserWhereInput = {
      ...(role ? { role } : {}),
      ...(search
        ? {
            OR: [{ email: { contains: search } }, { fullName: { contains: search } }],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total };
  }

  updateRole(id: string, role: UserRole): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data:
        role === UserRole.TEACHER
          ? { role }
          : {
              role,
              isInstructorVerified: false,
              autoApproveCourses: false,
              instructorVerifiedAt: null,
              instructorVerifiedById: null,
            },
    });
  }

  setActive(id: string, isActive: boolean): Promise<User> {
    return this.prisma.user.update({ where: { id }, data: { isActive } });
  }

  async updateInstructorTrust(
    id: string,
    adminId: string,
    input: {
      isInstructorVerified: boolean;
      autoApproveCourses: boolean;
      verificationNote?: string;
    },
  ): Promise<User> {
    const user = await this.getById(id);
    if (user.role !== UserRole.TEACHER) {
      throw new BadRequestException('Chỉ có thể cập nhật xác thực cho tài khoản giảng viên');
    }
    if (input.autoApproveCourses && !input.isInstructorVerified) {
      throw new BadRequestException('Chỉ giảng viên đã xác thực mới được bật tự duyệt');
    }

    const note =
      input.verificationNote !== undefined
        ? input.verificationNote.trim() || null
        : user.instructorVerificationNote;
    const verifiedAt =
      input.isInstructorVerified ? user.instructorVerifiedAt ?? new Date() : null;

    return this.prisma.user.update({
      where: { id },
      data: {
        isInstructorVerified: input.isInstructorVerified,
        autoApproveCourses: input.isInstructorVerified ? input.autoApproveCourses : false,
        instructorVerificationNote: note,
        instructorVerifiedAt: verifiedAt,
        instructorVerifiedById: input.isInstructorVerified ? adminId : null,
      },
    });
  }

  static sanitize(user: User): Omit<User, 'passwordHash'> {
    const { passwordHash: _passwordHash, ...safe } = user;
    return safe;
  }
}
