import { api } from './client';
import type { Test, TestSubmission, TestSubmissionResult } from '@/types/api';

export interface CreateQuestionInput {
  text: string;
  orderIndex: number;
  answers: { text: string; isCorrect: boolean }[];
}

export const testsApi = {
  listByCourse(courseId: string) {
    return api.get<Test[]>('/tests', { params: { courseId } });
  },
  getById(id: string) {
    return api.get<Test>(`/tests/${id}`);
  },
  create(body: {
    courseId: string;
    title: string;
    description?: string;
    passingScore?: number;
    questions: CreateQuestionInput[];
  }) {
    return api.post<Test>('/tests', body);
  },
  submit(id: string, answers: Record<string, string>) {
    return api.post<TestSubmissionResult>(
      `/tests/${id}/submit`,
      {
        answers: Object.entries(answers).map(([questionId, answerId]) => ({ questionId, answerId })),
      },
    );
  },
  mySubmissions(id: string) {
    return api.get<TestSubmission[]>(`/tests/${id}/submissions/me`);
  },
  remove(id: string) {
    return api.delete<void>(`/tests/${id}`);
  },
};
