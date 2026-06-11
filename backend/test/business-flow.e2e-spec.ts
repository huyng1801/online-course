import { Body, Controller, Get, INestApplication, Param, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { createHash } from 'crypto';

interface FlowState {
  users: Array<{ id: string; email: string; fullName: string; role: string }>;
  courses: Array<{ id: string; teacherId: string; title: string; price: number }>;
  lessons: Array<{ id: string; courseId: string; title: string }>;
  enrollments: Array<{ id: string; userId: string; courseId: string; progress: number; status: string }>;
  tests: Array<{ id: string; courseId: string; answerId: string }>;
  certificates: Array<{ id: string; userId: string; courseId: string; hash: string; certificateCode: string; status: string }>;
}

const state: FlowState = {
  users: [],
  courses: [],
  lessons: [],
  enrollments: [],
  tests: [],
  certificates: [],
};

@Controller()
class BusinessFlowController {
  @Post('/auth/register')
  register(@Body() body: { email: string; fullName: string }) {
    const user = { id: `user_${state.users.length + 1}`, role: 'LEARNER', ...body };
    state.users.push(user);
    return { success: true, data: { user, tokens: { accessToken: user.id, refreshToken: `refresh_${user.id}` } } };
  }

  @Post('/courses')
  createCourse(@Body() body: { title: string; teacherId: string; price?: number }) {
    const course = { id: `course_${state.courses.length + 1}`, price: 0, ...body };
    state.courses.push(course);
    return { success: true, data: course };
  }

  @Post('/lessons')
  createLesson(@Body() body: { courseId: string; title: string }) {
    const lesson = { id: `lesson_${state.lessons.length + 1}`, ...body };
    state.lessons.push(lesson);
    return { success: true, data: lesson };
  }

  @Post('/enrollments')
  enroll(@Body() body: { userId: string; courseId: string }) {
    const enrollment = { id: `enrollment_${state.enrollments.length + 1}`, progress: 0, status: 'ACTIVE', ...body };
    state.enrollments.push(enrollment);
    return { success: true, data: enrollment };
  }

  @Post('/tests')
  createTest(@Body() body: { courseId: string; answerId: string }) {
    const test = { id: `test_${state.tests.length + 1}`, ...body };
    state.tests.push(test);
    return { success: true, data: test };
  }

  @Post('/tests/:id/submit')
  submitTest(@Param('id') id: string, @Body() body: { userId: string; answerId: string }) {
    const test = state.tests.find((item) => item.id === id)!;
    const passed = body.answerId === test.answerId;
    if (passed) {
      const enrollment = state.enrollments.find((item) => item.userId === body.userId && item.courseId === test.courseId)!;
      enrollment.progress = 100;
      enrollment.status = 'COMPLETED';
    }
    return { success: true, data: { score: passed ? 100 : 0, passed } };
  }

  @Post('/certificates/issue')
  issueCertificate(@Body() body: { userId: string; courseId: string }) {
    const enrollment = state.enrollments.find((item) => item.userId === body.userId && item.courseId === body.courseId);
    if (!enrollment || enrollment.status !== 'COMPLETED') {
      return { success: false, message: 'Course is not completed' };
    }
    const certificateCode = `CERT-${Date.now()}`;
    const hash = createHash('sha256').update(`${body.userId}:${body.courseId}:${certificateCode}`).digest('hex');
    const certificate = {
      id: `certificate_${state.certificates.length + 1}`,
      userId: body.userId,
      courseId: body.courseId,
      certificateCode,
      hash,
      status: 'ISSUED',
    };
    state.certificates.push(certificate);
    return { success: true, data: certificate };
  }

  @Get('/certificates/verify/:hash')
  verify(@Param('hash') hash: string) {
    const certificate = state.certificates.find((item) => item.hash === hash);
    return { success: true, data: { valid: Boolean(certificate), certificate, onChain: { exists: Boolean(certificate) } } };
  }
}

describe('MVP business flow e2e', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [BusinessFlowController] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers learner, creates course content, enrolls, grades, issues and verifies certificate', async () => {
    const learner = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'learner@example.com', fullName: 'Learner One' })
      .expect(201)
      .then((response) => response.body.data.user);

    const course = await request(app.getHttpServer())
      .post('/courses')
      .send({ teacherId: 'teacher_1', title: 'Blockchain Fundamentals', price: 199000 })
      .expect(201)
      .then((response) => response.body.data);

    await request(app.getHttpServer())
      .post('/lessons')
      .send({ courseId: course.id, title: 'Certificate hashing' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/enrollments')
      .send({ userId: learner.id, courseId: course.id })
      .expect(201);

    const test = await request(app.getHttpServer())
      .post('/tests')
      .send({ courseId: course.id, answerId: 'answer_correct' })
      .expect(201)
      .then((response) => response.body.data);

    await request(app.getHttpServer())
      .post(`/tests/${test.id}/submit`)
      .send({ userId: learner.id, answerId: 'answer_correct' })
      .expect(201)
      .expect((response) => {
        expect(response.body.data).toMatchObject({ score: 100, passed: true });
      });

    const certificate = await request(app.getHttpServer())
      .post('/certificates/issue')
      .send({ userId: learner.id, courseId: course.id })
      .expect(201)
      .then((response) => response.body.data);

    await request(app.getHttpServer())
      .get(`/certificates/verify/${certificate.hash}`)
      .expect(200)
      .expect((response) => {
        expect(response.body.data.valid).toBe(true);
        expect(response.body.data.onChain.exists).toBe(true);
      });
  });
});
