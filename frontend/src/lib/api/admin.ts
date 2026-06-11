import { api } from './client';
import type {
  CertificateTier,
  CertificateTierPricing,
  Course,
  CourseModerationLog,
  CourseStatus,
  User,
  UserRole,
  PaginationMeta,
} from '@/types/api';

export interface AdminOverview {
  users: {
    total: number;
    learners: number;
    teachers: number;
    admins: number;
    verifiedTeachers: number;
    autoApprovedTeachers: number;
  };
  courses: {
    total: number;
    published: number;
    pendingReview: number;
    draft: number;
    archived: number;
  };
  enrollments: { total: number; active: number; completed: number; cancelled: number };
  certificates: { total: number; issued: number };
  payments: { total: number; paid: number };
  revenue: {
    gross: string;
    platformFee: string;
    instructorNet: string;
    currency: string;
    breakdown: {
      course: {
        paidOrders: number;
        gross: string;
        platformFee: string;
        instructorNet: string;
      };
      certificate: {
        paidOrders: number;
        gross: string;
        platformFee: string;
        instructorNet: string;
      };
    };
  };
}

export const adminApi = {
  overview() {
    return api.get<AdminOverview>('/admin/overview');
  },
  listCourses(status?: CourseStatus) {
    return api.get<Course[]>('/admin/courses', {
      params: status ? { status } : undefined,
    });
  },
  listUsers(params: { page?: number; limit?: number; role?: UserRole; search?: string }) {
    return api.getWithMeta<User[]>('/users', { params });
  },
  setUserRole(userId: string, role: UserRole) {
    return api.patch<User>(`/admin/users/${userId}/role`, { role });
  },
  updateInstructorTrust(
    userId: string,
    body: {
      isInstructorVerified: boolean;
      autoApproveCourses: boolean;
      verificationNote?: string;
    },
  ) {
    return api.patch<User>(`/admin/users/${userId}/instructor-trust`, body);
  },
  activate(userId: string) {
    return api.patch<User>(`/admin/users/${userId}/activate`);
  },
  deactivate(userId: string) {
    return api.patch<User>(`/admin/users/${userId}/deactivate`);
  },
  moderateCourse(courseId: string, body: { status: CourseStatus; note?: string }) {
    return api.patch<Course>(`/admin/courses/${courseId}/moderate`, body);
  },
  moderationLogs(courseId?: string) {
    return api.get<CourseModerationLog[]>('/admin/course-moderation-logs', {
      params: courseId ? { courseId } : undefined,
    });
  },
  listCertificatePricing(params?: { includeInactive?: boolean }) {
    return api.get<CertificateTierPricing[]>('/admin/certificate-pricing', { params });
  },
  createCertificatePricing(body: {
    tier: CertificateTier;
    label: string;
    price: number;
    currency?: string;
    features: string[];
    sortOrder?: number;
    isActive?: boolean;
  }) {
    return api.post<CertificateTierPricing>('/admin/certificate-pricing', body);
  },
  updateCertificatePricing(
    id: string,
    body: Partial<{
      tier: CertificateTier;
      label: string;
      price: number;
      currency: string;
      features: string[];
      sortOrder: number;
      isActive: boolean;
    }>,
  ) {
    return api.patch<CertificateTierPricing>(`/admin/certificate-pricing/${id}`, body);
  },
  deleteCertificatePricing(id: string) {
    return api.delete<void>(`/admin/certificate-pricing/${id}`);
  },
};

export type { PaginationMeta };
