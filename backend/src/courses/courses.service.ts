import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Course,
  CourseModerationActionSource,
  CourseStatus,
  NotificationType,
  Prisma,
  UserRole,
} from '@prisma/client';

import { slugify } from '../common/utils/slug.util';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

import { CourseListQueryDto } from './dto/course-list-query.dto';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';

type CourseViewer = { id: string; role: UserRole } | undefined;

@Injectable()
export class CoursesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(teacherId: string, dto: CreateCourseDto): Promise<Course> {
    const slug = await this.ensureUniqueSlug(dto.slug ?? slugify(dto.title));

    return this.prisma.course.create({
      data: {
        title: dto.title,
        slug,
        description: dto.description ?? dto.summary ?? '',
        thumbnailUrl: dto.thumbnailUrl ?? dto.coverImageUrl,
        price: dto.price ?? 0,
        status: CourseStatus.DRAFT,
        teacherId,
      },
    });
  }

  async list(query: CourseListQueryDto, viewer?: { id: string; role: UserRole }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const filters: Prisma.CourseWhereInput[] = [];

    if (query.teacherId) {
      filters.push({ teacherId: query.teacherId });
    }

    if (query.maxPrice !== undefined) {
      filters.push({ price: { lte: query.maxPrice } });
    }

    if (query.search) {
      filters.push({
        OR: [
          { title: { contains: query.search } },
          { description: { contains: query.search } },
        ],
      });
    }

    if (query.status) {
      filters.push({ status: query.status });
    }

    filters.push(this.buildVisibilityFilter(viewer));

    const where: Prisma.CourseWhereInput = filters.length > 0 ? { AND: filters } : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.course.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          teacher: {
            select: {
              id: true,
              fullName: true,
              email: true,
              isInstructorVerified: true,
              autoApproveCourses: true,
            },
          },
          _count: { select: { lessons: true, enrollments: true, reviews: true } },
        },
      }),
      this.prisma.course.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findBySlug(slug: string, viewer?: { id: string; role: UserRole }) {
    const course = await this.prisma.course.findUnique({
      where: { slug },
      include: {
        teacher: {
          select: {
            id: true,
            fullName: true,
            email: true,
            isInstructorVerified: true,
            autoApproveCourses: true,
          },
        },
        lessons: { orderBy: { orderIndex: 'asc' } },
        tests: { select: { id: true, title: true, passingScore: true } },
      },
    });
    if (!course || !this.canViewCourse(course, viewer)) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    return course;
  }

  async getById(id: string) {
    const course = await this.prisma.course.findUnique({ where: { id } });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    return course;
  }

  async update(id: string, viewer: { id: string; role: UserRole }, dto: UpdateCourseDto) {
    const course = await this.getById(id);
    this.assertOwnership(course, viewer);

    const data: Prisma.CourseUpdateInput = {};

    if (dto.title !== undefined) {
      data.title = dto.title;
    }

    if (dto.slug && dto.slug !== course.slug) {
      data.slug = await this.ensureUniqueSlug(dto.slug);
    }

    const nextDescription =
      dto.description !== undefined || dto.summary !== undefined
        ? dto.description ?? dto.summary ?? course.description
        : course.description;
    const descriptionChanged = nextDescription !== course.description;
    if (dto.description !== undefined || dto.summary !== undefined) {
      data.description = nextDescription;
    }

    if (dto.thumbnailUrl !== undefined || dto.coverImageUrl !== undefined) {
      data.thumbnailUrl = dto.thumbnailUrl ?? dto.coverImageUrl;
    }

    if (dto.price !== undefined) {
      data.price = dto.price;
    }

    const updated = await this.prisma.course.update({ where: { id }, data });

    if (
      viewer.role === UserRole.TEACHER &&
      descriptionChanged &&
      course.status === CourseStatus.PUBLISHED
    ) {
      return this.requestContentReviewForPublishedCourse({
        courseId: course.id,
        actorUserId: viewer.id,
        note: 'Khóa học đã được gửi duyệt lại do cập nhật mô tả khóa học.',
      });
    }

    return updated;
  }

  async remove(id: string, viewer: { id: string; role: UserRole }) {
    const course = await this.getById(id);
    this.assertOwnership(course, viewer);
    await this.prisma.course.delete({ where: { id } });
  }

  async publish(id: string, viewer: { id: string; role: UserRole }, status: CourseStatus) {
    const course = await this.getById(id);
    this.assertOwnership(course, viewer);

    if (viewer.role === UserRole.ADMIN) {
      return this.prisma.course.update({ where: { id }, data: { status } });
    }

    if (status === CourseStatus.PUBLISHED || status === CourseStatus.PENDING_REVIEW) {
      return this.submitForReview(id, viewer);
    }

    return this.prisma.course.update({ where: { id }, data: { status } });
  }

  async submitForReview(id: string, viewer: { id: string; role: UserRole }) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        teacher: {
          select: {
            id: true,
            fullName: true,
            isInstructorVerified: true,
            autoApproveCourses: true,
          },
        },
      },
    });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    this.assertOwnership(course, viewer);

    const autoApprove =
      viewer.role === UserRole.ADMIN ||
      (course.teacher.isInstructorVerified && course.teacher.autoApproveCourses);
    const nextStatus = autoApprove ? CourseStatus.PUBLISHED : CourseStatus.PENDING_REVIEW;
    const actionSource = autoApprove
      ? CourseModerationActionSource.AUTO_APPROVE
      : CourseModerationActionSource.TEACHER_SUBMIT;

    const [updated] = await this.prisma.$transaction([
      this.prisma.course.update({
        where: { id },
        data: { status: nextStatus },
      }),
      this.prisma.courseModerationLog.create({
        data: {
          courseId: course.id,
          actorUserId: viewer.id,
          fromStatus: course.status,
          toStatus: nextStatus,
          actionSource,
          note: autoApprove
            ? 'Khóa học được xuất bản ngay theo cơ chế tự duyệt của giảng viên đã xác thực.'
            : 'Giảng viên đã gửi khóa học để quản trị viên kiểm duyệt.',
        },
      }),
    ]);

    if (!autoApprove) {
      await this.notifyAdmins(
        NotificationType.COURSE_SUBMITTED_FOR_REVIEW,
        'Khóa học mới cần kiểm duyệt',
        `${course.teacher.fullName} đã gửi khóa học "${course.title}" để kiểm duyệt.`,
        {
          courseId: course.id,
          courseTitle: course.title,
          teacherId: course.teacherId,
          teacherName: course.teacher.fullName,
          status: nextStatus,
        },
      );
    }

    return updated;
  }

  async requestContentReviewForPublishedCourse(params: {
    courseId: string;
    actorUserId: string;
    note: string;
  }) {
    const course = await this.prisma.course.findUnique({
      where: { id: params.courseId },
      include: {
        teacher: {
          select: {
            id: true,
            fullName: true,
            isInstructorVerified: true,
            autoApproveCourses: true,
          },
        },
      },
    });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    if (course.status !== CourseStatus.PUBLISHED) {
      return course;
    }
    if (course.teacher.isInstructorVerified && course.teacher.autoApproveCourses) {
      return course;
    }

    const [updated] = await this.prisma.$transaction([
      this.prisma.course.update({
        where: { id: course.id },
        data: { status: CourseStatus.PENDING_REVIEW },
      }),
      this.prisma.courseModerationLog.create({
        data: {
          courseId: course.id,
          actorUserId: params.actorUserId,
          fromStatus: course.status,
          toStatus: CourseStatus.PENDING_REVIEW,
          actionSource: CourseModerationActionSource.CONTENT_REVIEW_RESUBMIT,
          note: params.note,
        },
      }),
    ]);

    await this.notifyAdmins(
      NotificationType.COURSE_RESUBMITTED_FOR_REVIEW,
      'Khóa học cần duyệt lại nội dung',
      `${course.teacher.fullName} đã cập nhật nội dung khóa "${course.title}" và khóa đã được đưa về hàng chờ duyệt.`,
      {
        courseId: course.id,
        courseTitle: course.title,
        teacherId: course.teacherId,
        teacherName: course.teacher.fullName,
        status: CourseStatus.PENDING_REVIEW,
        reason: params.note,
      },
    );

    return updated;
  }

  assertOwnership(course: Course, viewer: { id: string; role: UserRole }): void {
    if (viewer.role === UserRole.ADMIN) return;
    if (viewer.role === UserRole.TEACHER && course.teacherId === viewer.id) return;
    throw new ForbiddenException('Bạn không có quyền truy cập khóa học này');
  }

  private buildVisibilityFilter(viewer: CourseViewer): Prisma.CourseWhereInput {
    if (!viewer || viewer.role === UserRole.LEARNER) {
      return { status: CourseStatus.PUBLISHED };
    }
    if (viewer.role === UserRole.ADMIN) {
      return {};
    }
    return {
      OR: [{ status: CourseStatus.PUBLISHED }, { teacherId: viewer.id }],
    };
  }

  private canViewCourse(
    course: { status: CourseStatus; teacherId: string },
    viewer: CourseViewer,
  ): boolean {
    if (course.status === CourseStatus.PUBLISHED) return true;
    if (!viewer) return false;
    if (viewer.role === UserRole.ADMIN) return true;
    return viewer.role === UserRole.TEACHER && viewer.id === course.teacherId;
  }

  private async notifyAdmins(
    type: NotificationType,
    title: string,
    body: string,
    data: Record<string, unknown>,
  ) {
    const admins = await this.prisma.user.findMany({
      where: { role: UserRole.ADMIN, isActive: true },
      select: { id: true },
    });

    await Promise.all(
      admins.map((admin) =>
        this.notificationsService.create({
          userId: admin.id,
          type,
          title,
          body,
          data,
        }),
      ),
    );
  }

  private async ensureUniqueSlug(base: string): Promise<string> {
    const candidate = slugify(base);
    if (!candidate) {
      throw new ConflictException('Đường dẫn slug không hợp lệ');
    }
    const existing = await this.prisma.course.findUnique({ where: { slug: candidate } });
    if (!existing) return candidate;

    for (let i = 2; i < 1000; i++) {
      const next = `${candidate}-${i}`;
      const dup = await this.prisma.course.findUnique({ where: { slug: next } });
      if (!dup) return next;
    }
    throw new ConflictException('Không thể tạo slug duy nhất');
  }
}
