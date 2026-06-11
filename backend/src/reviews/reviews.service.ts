import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EnrollmentStatus } from '@prisma/client';

import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

import { UpsertReviewDto } from './dto/upsert-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async listByCourse(courseId: string) {
    await this.ensureCourseExists(courseId);
    const [items, aggregate] = await Promise.all([
      this.prisma.courseReview.findMany({
        where: { courseId },
        include: { user: { select: { id: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.courseReview.aggregate({
        where: { courseId },
        _avg: { rating: true, contentRating: true, instructorRating: true },
        _count: { rating: true },
      }),
    ]);

    const averageContentRating = aggregate._avg.contentRating ?? 0;
    const averageInstructorRating = aggregate._avg.instructorRating ?? 0;

    return {
      items,
      summary: {
        averageContentRating,
        averageInstructorRating,
        averageRating: (averageContentRating + averageInstructorRating) / 2,
        totalReviews: aggregate._count.rating,
      },
    };
  }

  async upsert(userId: string, courseId: string, dto: UpsertReviewDto) {
    await this.ensureCourseExists(courseId);
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment || enrollment.status === EnrollmentStatus.CANCELLED) {
      throw new ForbiddenException('Chỉ học viên đã đăng ký mới có thể đánh giá khóa học');
    }

    const existing = await this.prisma.courseReview.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    const rating = Math.round((dto.contentRating + dto.instructorRating) / 2);

    const review = await this.prisma.courseReview.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: {
        userId,
        courseId,
        rating,
        contentRating: dto.contentRating,
        instructorRating: dto.instructorRating,
        comment: dto.comment,
      },
      update: {
        rating,
        contentRating: dto.contentRating,
        instructorRating: dto.instructorRating,
        comment: dto.comment,
      },
      include: {
        user: { select: { id: true, fullName: true } },
        course: { select: { id: true, title: true, slug: true, teacherId: true } },
      },
    });

    if (review.course.teacherId !== userId) {
      await this.notificationsService.create({
        userId: review.course.teacherId,
        type: 'REVIEW_RECEIVED',
        title: existing ? 'Đánh giá đã được cập nhật' : 'Đánh giá khóa học mới',
        body: `${review.user.fullName} ${existing ? 'đã cập nhật đánh giá' : 'vừa gửi đánh giá mới'} cho "${review.course.title}" (nội dung ${review.contentRating}/5, giảng viên ${review.instructorRating}/5).`,
        data: {
          courseId: review.course.id,
          courseTitle: review.course.title,
          courseSlug: review.course.slug,
          rating: review.rating,
          contentRating: review.contentRating,
          instructorRating: review.instructorRating,
          reviewerId: review.user.id,
          reviewerName: review.user.fullName,
          updated: Boolean(existing),
        },
      });
    }

    return review;
  }

  async remove(userId: string, courseId: string) {
    await this.prisma.courseReview.delete({
      where: { userId_courseId: { userId, courseId } },
    });
  }

  private async ensureCourseExists(courseId: string) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
  }
}
