import { api } from './client';
import type { Enrollment } from '@/types/api';

export const enrollmentsApi = {
  enroll(courseId: string) {
    return api.post<Enrollment>('/enrollments', { courseId });
  },
  myEnrollments() {
    return api.get<Enrollment[]>('/enrollments/me');
  },
  getOne(id: string) {
    return api.get<Enrollment>(`/enrollments/${id}`);
  },
  updateProgress(courseId: string, progress: number) {
    return api.patch<Enrollment>(`/enrollments/courses/${courseId}/progress`, { progress });
  },
};
