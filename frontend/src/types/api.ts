// Domain types mirroring the backend Prisma models, with sensitive fields stripped.

export type UserRole = 'LEARNER' | 'TEACHER' | 'ADMIN';
export type CourseStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'ARCHIVED';
export type CourseModerationActionSource =
  | 'TEACHER_SUBMIT'
  | 'ADMIN_APPROVE'
  | 'ADMIN_REJECT'
  | 'ADMIN_ARCHIVE'
  | 'AUTO_APPROVE'
  | 'CONTENT_REVIEW_RESUBMIT';
export type LessonAssetStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type PaymentType = 'COURSE_PURCHASE' | 'CERTIFICATE_NFT';
export type PaymentProvider = 'ZALOPAY';
export type ZaloPayCheckoutMethod =
  | 'ALL'
  | 'AUTO'
  | 'QR'
  | 'ATM'
  | 'CARD'
  | 'ZALOPAY_APP'
  | 'VIETQR'
  | 'INTERNATIONAL_CARD'
  | 'DOMESTIC_CARD'
  | 'ZALOPAY_WALLET'
  | 'BNPL';
export type CertificateStatus = 'PENDING' | 'ISSUED' | 'FAILED';
export type CertificateTier = 'STANDARD' | 'PRO' | 'EMPLOYER_VERIFY';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  isInstructorVerified: boolean;
  autoApproveCourses: boolean;
  instructorVerificationNote?: string | null;
  instructorVerifiedAt?: string | null;
  instructorVerifiedById?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn: string;
}

export interface AuthResult {
  user: User;
  tokens: AuthTokens;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnailUrl: string | null;
  price: string | number;
  status: CourseStatus;
  teacherId: string;
  teacher?: {
    id: string;
    fullName: string;
    email?: string;
    isInstructorVerified?: boolean;
    autoApproveCourses?: boolean;
  };
  createdAt: string;
  updatedAt: string;
  _count?: { lessons: number; enrollments: number; reviews?: number };
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  orderIndex: number;
  videoPublicId: string | null;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  format: string | null;
  bytes: number | null;
  assetStatus: LessonAssetStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  progress: number;
  enrolledAt: string;
  completedAt: string | null;
  course?: Course;
}

export interface Answer {
  id: string;
  questionId: string;
  content: string;
  // isCorrect is hidden when fetching as a learner; included for teacher views.
  isCorrect?: boolean;
}

export interface Question {
  id: string;
  testId: string;
  content: string;
  orderIndex: number;
  answers: Answer[];
}

export interface Test {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  passingScore: number;
  questions: Question[];
}

export interface TestSubmission {
  id: string;
  testId: string;
  userId: string;
  answers: Record<string, string>;
  score: number;
  passed: boolean;
  submittedAt: string;
}

export interface TestSubmissionResult {
  submission: TestSubmission;
  score: number;
  passed: boolean;
  total: number;
  correctCount: number;
}

export interface Payment {
  id: string;
  userId: string;
  courseId: string;
  amount: string | number;
  grossAmount: string | number;
  platformFeeAmount: string | number;
  instructorRevenueAmount: string | number;
  currency: string;
  status: PaymentStatus;
  paymentType: PaymentType;
  certificateTier?: CertificateTier | null;
  walletAddress?: string | null;
  nftTokenId?: string | null;
  nftContractAddress?: string | null;
  reference: string;
  paidAt: string | null;
  createdAt: string;
  course?: Course;
}

export interface ZaloPayPaymentUrl {
  paymentUrl: string;
  appTransId?: string;
  provider?: 'ZALOPAY';
  orderToken?: string;
  qrCodeUrl?: string;
  checkoutMethod?: ZaloPayCheckoutMethod;
  preferredPaymentMethods?: string[];
  bankCode?: string;
}

export interface ZaloPayReturnResult {
  payment: Payment;
  paid: boolean;
  validSignature: boolean;
  zalopay: Record<string, string>;
  zalopayMessage?: string;
}

export interface Certificate {
  id: string;
  userId: string;
  courseId: string;
  paymentId?: string | null;
  certificateCode: string;
  hash: string;
  txHash: string | null;
  status: CertificateStatus;
  tier?: CertificateTier | null;
  walletAddress?: string | null;
  tokenId?: string | null;
  metadataUri?: string | null;
  nftContractAddress?: string | null;
  employerProofPayload?: Record<string, unknown> | null;
  employerProofSignature?: string | null;
  issuedAt: string | null;
  createdAt: string;
  course?: Course;
  user?: Pick<User, 'id' | 'fullName' | 'email'>;
}

export interface CertificateVerification {
  valid: boolean;
  certificate?: Certificate;
  onChain?: {
    exists: boolean;
    issuer?: string;
    timestamp?: number;
    tokenId?: string;
    recipient?: string;
    tokenUri?: string;
    contractAddress?: string;
  };
  employerProof?: {
    payload: Record<string, unknown>;
    signature?: string | null;
    algorithm?: string;
  };
}

export interface CertificateTierPricing {
  id?: string;
  tier: CertificateTier;
  label: string;
  price: number;
  currency: string;
  features: string[];
  sortOrder?: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CourseReview {
  id: string;
  userId: string;
  courseId: string;
  rating: number;
  contentRating: number;
  instructorRating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  user?: Pick<User, 'id' | 'fullName'>;
}

export interface CourseReviewSummary {
  averageContentRating: number;
  averageInstructorRating: number;
  averageRating: number;
  totalReviews: number;
}

export interface CourseReviewsResponse {
  items: CourseReview[];
  summary: CourseReviewSummary;
}

export interface WishlistItem {
  id: string;
  userId: string;
  courseId: string;
  createdAt: string;
  course: Course;
}

export interface TeacherAnalyticsOverview {
  courses: {
    total: number;
    published: number;
    pendingReview: number;
    draft: number;
    archived: number;
  };
  enrollments: { total: number; active: number; completed: number; cancelled: number };
  revenue: {
    paidOrders: number;
    gross: string;
    platformFee: string;
    instructorNet: string;
    amount: string;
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
  certificates: { issued: number };
  reviews: {
    averageRating: number;
    averageContentRating: number;
    averageInstructorRating: number;
    totalReviews: number;
  };
  tests: { submissions: number; averageScore: number };
  recentCourses: Pick<Course, 'id' | 'title' | 'status' | 'price'>[];
}

export interface CourseModerationLog {
  id: string;
  courseId: string;
  actorUserId: string | null;
  fromStatus: CourseStatus;
  toStatus: CourseStatus;
  actionSource: CourseModerationActionSource;
  note: string | null;
  createdAt: string;
  course?: Pick<Course, 'id' | 'title' | 'slug' | 'status'>;
  actorUser?: Pick<User, 'id' | 'fullName' | 'email'>;
}

export type NotificationType =
  | 'PAYMENT_SUCCEEDED'
  | 'COURSE_APPROVED'
  | 'COURSE_REJECTED'
  | 'COURSE_ARCHIVED'
  | 'COURSE_SUBMITTED_FOR_REVIEW'
  | 'COURSE_RESUBMITTED_FOR_REVIEW'
  | 'CERTIFICATE_ISSUED'
  | 'REVIEW_RECEIVED'
  | 'INSTRUCTOR_VERIFIED'
  | 'INSTRUCTOR_UNVERIFIED';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListMeta {
  total: number;
  unread: number;
  take: number;
  skip: number;
}

export interface SignedUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  signature: string;
  resourceType: 'video';
  uploadPreset?: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    [k: string]: unknown;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
