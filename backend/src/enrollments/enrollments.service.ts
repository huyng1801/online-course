import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CourseStatus,
  Enrollment,
  EnrollmentStatus,
  PaymentStatus,
  PaymentType,
  Prisma,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Enrolls a learner into a course. Free courses enroll immediately;
   * paid courses require a successful payment record before enrolling.
   */
  async enroll(userId: string, courseId: string): Promise<Enrollment> {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    if (course.status !== CourseStatus.PUBLISHED) {
      throw new BadRequestException('Khóa học chưa sẵn sàng để đăng ký');
    }

    const existing = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) {
      throw new ConflictException('Bạn đã đăng ký khóa học này');
    }

    const price = course.price.toNumber();
    if (price > 0) {
      const paid = await this.prisma.payment.findFirst({
        where: {
          userId,
          courseId,
          status: PaymentStatus.PAID,
          paymentType: PaymentType.COURSE_PURCHASE,
        },
      });
      if (!paid) {
        throw new BadRequestException('Cần thanh toán trước khi đăng ký khóa học');
      }
    }

    return this.prisma.enrollment.create({
      data: { userId, courseId, status: EnrollmentStatus.ACTIVE },
    });
  }

  async listByUser(userId: string) {
    return this.prisma.enrollment.findMany({
      where: { userId },
      include: {
        course: {
          include: { teacher: { select: { id: true, fullName: true } } },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    });
  }

  async getOne(userId: string, enrollmentId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: { course: true },
    });
    if (!enrollment) {
      throw new NotFoundException('Không tìm thấy bản ghi đăng ký');
    }
    if (enrollment.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền xem bản ghi đăng ký này');
    }
    return enrollment;
  }

  async updateProgress(userId: string, courseId: string, progress: number) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) {
      throw new NotFoundException('Không tìm thấy bản ghi đăng ký');
    }

    const data: Prisma.EnrollmentUpdateInput = { progress };
    if (progress >= 100) {
      data.status = EnrollmentStatus.COMPLETED;
      data.completedAt = new Date();
    }

    return this.prisma.enrollment.update({
      where: { userId_courseId: { userId, courseId } },
      data,
    });
  }

  async ensureCompleted(userId: string, courseId: string): Promise<Enrollment> {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) {
      throw new NotFoundException('Bạn chưa đăng ký khóa học này');
    }
    if (enrollment.status !== EnrollmentStatus.COMPLETED) {
      throw new BadRequestException('Khóa học chưa hoàn thành');
    }
    return enrollment;
  }
}

