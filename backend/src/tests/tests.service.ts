import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Test, UserRole } from '@prisma/client';

import { EnrollmentsService } from '../enrollments/enrollments.service';
import { PrismaService } from '../prisma/prisma.service';

import { CreateTestDto } from './dto/create-test.dto';
import { SubmitTestDto } from './dto/submit-test.dto';

@Injectable()
export class TestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly enrollmentsService: EnrollmentsService,
  ) {}

  async create(viewer: { id: string; role: UserRole }, dto: CreateTestDto): Promise<Test> {
    await this.assertCourseAccess(dto.courseId, viewer);

    return this.prisma.test.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        description: dto.description,
        passingScore: dto.passingScore ?? 70,
        questions: {
          create: dto.questions.map((q) => ({
            content: q.text,
            orderIndex: q.orderIndex,
            answers: {
              create: q.answers.map((a) => ({ content: a.text, isCorrect: a.isCorrect })),
            },
          })),
        },
      },
    });
  }

  /**
   * Returns the test with questions and answers but masks the correct flag
   * for non-owner viewers.
   */
  async getForViewer(testId: string, viewer: { id: string; role: UserRole }) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId },
      include: {
        course: { select: { id: true, teacherId: true } },
        questions: {
          orderBy: { orderIndex: 'asc' },
          include: { answers: true },
        },
      },
    });
    if (!test) {
      throw new NotFoundException('Không tìm thấy bài kiểm tra');
    }

    const isOwner =
      viewer.role === UserRole.ADMIN ||
      (viewer.role === UserRole.TEACHER && test.course.teacherId === viewer.id);

    if (!isOwner) {
      // Hide correct answers from learners.
      test.questions.forEach((q) => {
        q.answers = q.answers.map((a) => ({ ...a, isCorrect: false }));
      });
    }

    return test;
  }

  async listByCourse(courseId: string) {
    return this.prisma.test.findMany({
      where: { courseId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async remove(testId: string, viewer: { id: string; role: UserRole }) {
    const test = await this.prisma.test.findUnique({ where: { id: testId } });
    if (!test) {
      throw new NotFoundException('Không tìm thấy bài kiểm tra');
    }
    await this.assertCourseAccess(test.courseId, viewer);
    await this.prisma.test.delete({ where: { id: testId } });
  }

  /**
   * Auto-grades a learner's submission.
  * Score = (correct / total) * 100, rounded to the nearest integer.
   * Passed if score >= test.passingScore.
   */
  async submit(userId: string, testId: string, dto: SubmitTestDto) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId },
      include: { questions: { include: { answers: true } } },
    });
    if (!test) {
      throw new NotFoundException('Không tìm thấy bài kiểm tra');
    }

    if (test.questions.length === 0) {
      throw new BadRequestException('Bài kiểm tra chưa có câu hỏi');
    }

    // Build a map of correct answers per question.
    const correctByQuestion = new Map<string, Set<string>>();
    for (const q of test.questions) {
      correctByQuestion.set(
        q.id,
        new Set(q.answers.filter((a) => a.isCorrect).map((a) => a.id)),
      );
    }

    let correctCount = 0;
    for (const submitted of dto.answers) {
      const correctSet = correctByQuestion.get(submitted.questionId);
      if (correctSet?.has(submitted.answerId)) {
        correctCount++;
      }
    }

    const total = test.questions.length;
    const score = Math.round((correctCount / total) * 100);
    const passed = score >= test.passingScore;

    const submission = await this.prisma.testSubmission.create({
      data: {
        testId,
        userId,
        answers: dto.answers as unknown as object,
        score,
        passed,
      },
    });

    // If passed and this is the only / final test, mark course progress 100.
    if (passed) {
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId: test.courseId } },
      });
      if (enrollment) {
        await this.enrollmentsService.updateProgress(userId, test.courseId, 100);
      }
    }

    return { submission, score, passed, total, correctCount };
  }

  async listMySubmissions(userId: string, testId: string) {
    return this.prisma.testSubmission.findMany({
      where: { userId, testId },
      orderBy: { submittedAt: 'desc' },
    });
  }

  private async assertCourseAccess(
    courseId: string,
    viewer: { id: string; role: UserRole },
  ): Promise<void> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { teacherId: true },
    });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }
    if (viewer.role === UserRole.ADMIN) return;
    if (viewer.role === UserRole.TEACHER && course.teacherId === viewer.id) return;
    throw new ForbiddenException('Bạn không có quyền truy cập khóa học này');
  }
}

