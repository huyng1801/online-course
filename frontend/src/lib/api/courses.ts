import { api } from './client';
import type { Course, CourseStatus, PaginationMeta } from '@/types/api';

export interface CourseListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: CourseStatus;
  teacherId?: string;
}

export interface CreateCourseInput {
  title: string;
  slug?: string;
  description: string;
  thumbnailUrl?: string;
  price?: number;
}

export const coursesApi = {
  async list(params: CourseListParams = {}) {
    return api.getWithMeta<Course[]>('/courses', { params });
  },
  getById(id: string) {
    return api.get<Course>(`/courses/${id}`);
  },
  getBySlug(slug: string) {
    return api.get<Course>(`/courses/slug/${slug}`);
  },
  create(body: CreateCourseInput) {
    return api.post<Course>('/courses', body);
  },
  update(id: string, body: Partial<CreateCourseInput>) {
    return api.patch<Course>(`/courses/${id}`, body);
  },
  submitForReview(id: string) {
    return api.post<Course>(`/teacher/courses/${id}/submit-for-review`);
  },
  setStatus(id: string, status: CourseStatus) {
    return api.patch<Course>(`/courses/${id}/status`, { status });
  },
  remove(id: string) {
    return api.delete<void>(`/courses/${id}`);
  },
};

export type { PaginationMeta };
