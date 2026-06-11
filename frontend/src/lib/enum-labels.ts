import type {
  CertificateStatus,
  CertificateTier,
  CourseModerationActionSource,
  CourseStatus,
  EnrollmentStatus,
  LessonAssetStatus,
  NotificationType,
  PaymentStatus,
  PaymentType,
  UserRole,
} from '@/types/api';

const UNKNOWN_LABEL = 'Không xác định';

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  LEARNER: 'Học viên',
  TEACHER: 'Giảng viên',
  ADMIN: 'Quản trị viên',
};

export const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  DRAFT: 'Bản nháp',
  PENDING_REVIEW: 'Chờ duyệt',
  PUBLISHED: 'Đã xuất bản',
  ARCHIVED: 'Đã lưu trữ',
};

export const COURSE_MODERATION_ACTION_LABELS: Record<CourseModerationActionSource, string> = {
  TEACHER_SUBMIT: 'Giảng viên gửi duyệt',
  ADMIN_APPROVE: 'Quản trị duyệt',
  ADMIN_REJECT: 'Quản trị từ chối',
  ADMIN_ARCHIVE: 'Quản trị gỡ khỏi sàn',
  AUTO_APPROVE: 'Tự duyệt',
  CONTENT_REVIEW_RESUBMIT: 'Gửi duyệt lại nội dung',
};

export const LESSON_ASSET_STATUS_LABELS: Record<LessonAssetStatus, string> = {
  PENDING: 'Đang chờ xử lý',
  PROCESSING: 'Đang xử lý',
  READY: 'Sẵn sàng',
  FAILED: 'Xử lý thất bại',
};

export const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  ACTIVE: 'Đang học',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  FAILED: 'Thất bại',
  REFUNDED: 'Đã hoàn tiền',
};

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  COURSE_PURCHASE: 'Mua khóa học',
  CERTIFICATE_NFT: 'Mua chứng chỉ NFT',
};

export const CERTIFICATE_STATUS_LABELS: Record<CertificateStatus, string> = {
  PENDING: 'Đang chờ',
  ISSUED: 'Đã cấp',
  FAILED: 'Thất bại',
};

export const CERTIFICATE_TIER_LABELS: Record<CertificateTier, string> = {
  STANDARD: 'Tiêu chuẩn',
  PRO: 'Chuyên nghiệp',
  EMPLOYER_VERIFY: 'Xác minh nhà tuyển dụng',
};

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  PAYMENT_SUCCEEDED: 'Thanh toán',
  COURSE_APPROVED: 'Khóa học',
  COURSE_REJECTED: 'Khóa học',
  COURSE_ARCHIVED: 'Khóa học',
  COURSE_SUBMITTED_FOR_REVIEW: 'Kiểm duyệt',
  COURSE_RESUBMITTED_FOR_REVIEW: 'Kiểm duyệt',
  CERTIFICATE_ISSUED: 'Chứng chỉ',
  REVIEW_RECEIVED: 'Đánh giá',
  INSTRUCTOR_VERIFIED: 'Xác thực giảng viên',
  INSTRUCTOR_UNVERIFIED: 'Xác thực giảng viên',
};

function getLabel<T extends string>(
  value: T | null | undefined,
  labels: Record<T, string>,
  emptyLabel = UNKNOWN_LABEL,
): string {
  if (!value) return emptyLabel;
  return labels[value] ?? UNKNOWN_LABEL;
}

export function labelUserRole(value: UserRole | null | undefined): string {
  return getLabel(value, USER_ROLE_LABELS);
}

export function labelCourseStatus(value: CourseStatus | null | undefined): string {
  return getLabel(value, COURSE_STATUS_LABELS);
}

export function labelCourseModerationAction(
  value: CourseModerationActionSource | null | undefined,
): string {
  return getLabel(value, COURSE_MODERATION_ACTION_LABELS);
}

export function labelLessonAssetStatus(value: LessonAssetStatus | null | undefined): string {
  return getLabel(value, LESSON_ASSET_STATUS_LABELS);
}

export function labelEnrollmentStatus(value: EnrollmentStatus | null | undefined): string {
  return getLabel(value, ENROLLMENT_STATUS_LABELS);
}

export function labelPaymentStatus(value: PaymentStatus | null | undefined): string {
  return getLabel(value, PAYMENT_STATUS_LABELS);
}

export function labelPaymentType(value: PaymentType | null | undefined): string {
  return getLabel(value, PAYMENT_TYPE_LABELS);
}

export function labelCertificateStatus(value: CertificateStatus | null | undefined): string {
  return getLabel(value, CERTIFICATE_STATUS_LABELS);
}

export function labelCertificateTier(
  value: CertificateTier | null | undefined,
  emptyLabel = 'Tiêu chuẩn',
): string {
  return getLabel(value, CERTIFICATE_TIER_LABELS, emptyLabel);
}

export function labelNotificationType(value: NotificationType | null | undefined): string {
  return getLabel(value, NOTIFICATION_TYPE_LABELS);
}
