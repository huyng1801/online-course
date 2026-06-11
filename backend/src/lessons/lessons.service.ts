import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CourseStatus, Lesson, LessonAssetStatus, UserRole } from '@prisma/client';

import { CoursesService } from '../courses/courses.service';
import { PrismaService } from '../prisma/prisma.service';

import { AttachLessonVideoDto } from './dto/attach-lesson-video.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';

@Injectable()
export class LessonsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly coursesService: CoursesService,
  ) {}

  async create(viewer: { id: string; role: UserRole }, dto: CreateLessonDto): Promise<Lesson> {
    await this.assertCourseAccess(dto.courseId, viewer);
    return this.prisma.lesson.create({ data: dto });
  }

  async listByCourse(courseId: string): Promise<Lesson[]> {
    return this.prisma.lesson.findMany({
      where: { courseId },
      orderBy: { orderIndex: 'asc' },
    });
  }

  async getById(id: string): Promise<Lesson> {
    const lesson = await this.prisma.lesson.findUnique({ where: { id } });
    if (!lesson) {
      throw new NotFoundException('Không tìm thấy bài học');
    }
    return lesson;
  }

  async update(id: string, viewer: { id: string; role: UserRole }, dto: UpdateLessonDto) {
    const lesson = await this.getById(id);
    const course = await this.assertCourseAccess(lesson.courseId, viewer);
    const nextDescription =
      dto.description !== undefined ? dto.description ?? null : lesson.description;
    const descriptionChanged = nextDescription !== lesson.description;

    const updated = await this.prisma.lesson.update({ where: { id }, data: dto });

    if (
      viewer.role === UserRole.TEACHER &&
      descriptionChanged &&
      course.status === CourseStatus.PUBLISHED
    ) {
      await this.coursesService.requestContentReviewForPublishedCourse({
        courseId: course.id,
        actorUserId: viewer.id,
        note: `Bài học "${lesson.title}" đã thay đổi mô tả và cần kiểm duyệt lại nội dung khóa học.`,
      });
    }

    return updated;
  }

  async remove(id: string, viewer: { id: string; role: UserRole }) {
    const lesson = await this.getById(id);
    const course = await this.assertCourseAccess(lesson.courseId, viewer);
    await this.prisma.lesson.delete({ where: { id } });

    if (
      viewer.role === UserRole.TEACHER &&
      course.status === CourseStatus.PUBLISHED &&
      (lesson.videoUrl || lesson.videoPublicId)
    ) {
      await this.coursesService.requestContentReviewForPublishedCourse({
        courseId: course.id,
        actorUserId: viewer.id,
        note: `Bài học "${lesson.title}" đã bị gỡ video hoặc xóa khỏi khóa học và cần duyệt lại.`,
      });
    }
  }

  async attachVideo(
    id: string,
    viewer: { id: string; role: UserRole },
    dto: AttachLessonVideoDto,
  ) {
    const lesson = await this.getById(id);
    const course = await this.assertCourseAccess(lesson.courseId, viewer);
    const videoChanged =
      lesson.videoPublicId !== dto.publicId ||
      lesson.videoUrl !== dto.secureUrl ||
      lesson.thumbnailUrl !== dto.thumbnailUrl;

    const updated = await this.prisma.lesson.update({
      where: { id },
      data: {
        videoPublicId: dto.publicId,
        videoUrl: dto.secureUrl,
        thumbnailUrl: dto.thumbnailUrl,
        durationSeconds: dto.durationSeconds,
        format: dto.format,
        bytes: dto.bytes,
        assetStatus: LessonAssetStatus.READY,
      },
    });

    if (
      viewer.role === UserRole.TEACHER &&
      videoChanged &&
      course.status === CourseStatus.PUBLISHED
    ) {
      await this.coursesService.requestContentReviewForPublishedCourse({
        courseId: course.id,
        actorUserId: viewer.id,
        note: `Bài học "${lesson.title}" đã thay đổi video và cần kiểm duyệt lại.`,
      });
    }

    return updated;
  }

  private async assertCourseAccess(
    courseId: string,
    viewer: { id: string; role: UserRole },
  ): Promise<{ id: string; teacherId: string; status: CourseStatus }> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, teacherId: true, status: true },
    });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    if (viewer.role === UserRole.ADMIN) return course;
    if (viewer.role === UserRole.TEACHER && course.teacherId === viewer.id) return course;
    throw new ForbiddenException('Bạn không có quyền truy cập khóa học này');
  }
}
