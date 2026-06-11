import { api } from './client';
import type { CourseReview, CourseReviewsResponse } from '@/types/api';

export const reviewsApi = {
  list(courseId: string) {
    return api.get<CourseReviewsResponse>(`/courses/${courseId}/reviews`);
  },
  save(
    courseId: string,
    body: { contentRating: number; instructorRating: number; comment?: string },
  ) {
    return api.put<CourseReview>(`/courses/${courseId}/reviews/me`, body);
  },
  remove(courseId: string) {
    return api.delete<void>(`/courses/${courseId}/reviews/me`);
  },
};
