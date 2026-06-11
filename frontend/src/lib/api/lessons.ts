import { api } from './client';
import type { Lesson } from '@/types/api';

export const lessonsApi = {
  listByCourse(courseId: string) {
    return api.get<Lesson[]>('/lessons', { params: { courseId } });
  },
  getById(id: string) {
    return api.get<Lesson>(`/lessons/${id}`);
  },
  create(body: {
    courseId: string;
    title: string;
    description?: string;
    orderIndex?: number;
  }) {
    return api.post<Lesson>('/lessons', body);
  },
  update(id: string, body: Partial<{ title: string; description: string; orderIndex: number }>) {
    return api.patch<Lesson>(`/lessons/${id}`, body);
  },
  attachVideo(
    id: string,
    body: {
      publicId: string;
      secureUrl: string;
      thumbnailUrl?: string;
      durationSeconds?: number;
      format?: string;
      bytes?: number;
    },
  ) {
    return api.patch<Lesson>(`/lessons/${id}/video`, body);
  },
  remove(id: string) {
    return api.delete<void>(`/lessons/${id}`);
  },
};
