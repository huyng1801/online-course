import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        course: {
          include: {
            teacher: { select: { id: true, fullName: true } },
            _count: { select: { lessons: true, enrollments: true, reviews: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async add(userId: string, courseId: string) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    try {
      return await this.prisma.wishlistItem.create({
        data: { userId, courseId },
        include: { course: true },
      });
    } catch {
      throw new ConflictException('Khóa học đã có trong danh sách yêu thích');
    }
  }

  async remove(userId: string, courseId: string) {
    await this.prisma.wishlistItem.delete({
      where: { userId_courseId: { userId, courseId } },
    });
  }
}

