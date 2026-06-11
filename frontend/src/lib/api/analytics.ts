import { api } from './client';
import type { TeacherAnalyticsOverview } from '@/types/api';

export const analyticsApi = {
  teacherOverview() {
    return api.get<TeacherAnalyticsOverview>('/teacher/analytics');
  },
};