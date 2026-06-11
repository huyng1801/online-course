import { UserRole } from '@prisma/client';

import { EnrollmentsService } from '../enrollments/enrollments.service';
import { PrismaService } from '../prisma/prisma.service';

import { TestsService } from './tests.service';

describe('TestsService', () => {
  it('auto-grades submissions and marks course progress complete when passed', async () => {
    const prisma = {
      test: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'test_1',
          courseId: 'course_1',
          passingScore: 70,
          questions: [
            {
              id: 'question_1',
              answers: [
                { id: 'answer_1', isCorrect: true },
                { id: 'answer_2', isCorrect: false },
              ],
            },
            {
              id: 'question_2',
              answers: [
                { id: 'answer_3', isCorrect: false },
                { id: 'answer_4', isCorrect: true },
              ],
            },
          ],
        }),
      },
      testSubmission: {
        create: jest.fn().mockImplementation(async ({ data }) => ({
          id: 'submission_1',
          ...data,
          submittedAt: new Date('2026-01-01T00:00:00.000Z'),
        })),
      },
      enrollment: {
        findUnique: jest.fn().mockResolvedValue({ id: 'enrollment_1' }),
      },
    };
    const enrollmentsService = {
      updateProgress: jest.fn().mockResolvedValue({ progress: 100 }),
    };
    const service = new TestsService(
      prisma as unknown as PrismaService,
      enrollmentsService as unknown as EnrollmentsService,
    );

    const result = await service.submit('user_1', 'test_1', {
      answers: [
        { questionId: 'question_1', answerId: 'answer_1' },
        { questionId: 'question_2', answerId: 'answer_4' },
      ],
    });

    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.correctCount).toBe(2);
    expect(result.total).toBe(2);
    expect(prisma.testSubmission.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        testId: 'test_1',
        userId: 'user_1',
        score: 100,
        passed: true,
      }),
    });
    expect(enrollmentsService.updateProgress).toHaveBeenCalledWith('user_1', 'course_1', 100);
  });
});