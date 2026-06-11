/**
 * Seed Prisma cho sàn khóa học + chứng chỉ NFT V1.
 *
 * Tạo dữ liệu mẫu có thể tái lập cho:
 * - luồng end-to-end học viên (tài khoản mới, khóa miễn phí)
 * - analytics giảng viên (doanh thu khóa học + chứng chỉ)
 * - gói chứng chỉ NFT (99k / 199k / 299k)
 * - kiểm duyệt quản trị (khóa bản nháp)
 */
import {
  CertificateStatus,
  CertificateTier,
  CourseModerationActionSource,
  CourseStatus,
  EnrollmentStatus,
  LessonAssetStatus,
  NotificationType,
  PaymentStatus,
  PaymentType,
  Prisma,
  PrismaClient,
  UserRole,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, createHmac } from 'crypto';
import { lessonMedia, SEED_COURSE_THUMBNAILS, SEED_VIDEOS } from './seed-media';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'Password@123';
const CERTIFICATE_CONTRACT_ADDRESS = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
const EMPLOYER_PROOF_SECRET = 'seed-employer-proof-secret';
const DEFAULT_CERTIFICATE_PRICING = [
  {
    tier: CertificateTier.STANDARD,
    label: 'Chứng chỉ NFT Tiêu chuẩn',
    price: 99_000,
    currency: 'VND',
    features: ['NFT không thể chuyển nhượng', 'Trang xác minh công khai', 'Neo hash lên blockchain'],
    sortOrder: 1,
    isActive: true,
  },
  {
    tier: CertificateTier.PRO,
    label: 'Chứng chỉ NFT Chuyên nghiệp',
    price: 199_000,
    currency: 'VND',
    features: [
      'NFT không thể chuyển nhượng',
      'Trang xác minh công khai',
      'Bộ metadata và bằng chứng mở rộng',
    ],
    sortOrder: 2,
    isActive: true,
  },
  {
    tier: CertificateTier.EMPLOYER_VERIFY,
    label: 'Chứng chỉ NFT Xác minh nhà tuyển dụng',
    price: 299_000,
    currency: 'VND',
    features: [
      'NFT không thể chuyển nhượng',
      'Trang xác minh công khai',
      'Bằng chứng xác minh nhà tuyển dụng (có chữ ký)',
    ],
    sortOrder: 3,
    isActive: true,
  },
] as const;

const DEMO_USERS = {
  admin: { email: 'admin@onlinecourse.local', fullName: 'Quản trị viên nền tảng', role: UserRole.ADMIN },
  teacher: { email: 'teacher@onlinecourse.local', fullName: 'Nguyễn Minh Khoa', role: UserRole.TEACHER },
  teacher2: { email: 'teacher2@onlinecourse.local', fullName: 'Trần Bảo Châu', role: UserRole.TEACHER },
  learnerFresh: {
    email: 'learner@onlinecourse.local',
    fullName: 'Lê Hoàng Nam',
    role: UserRole.LEARNER,
  },
  learnerCompleted: {
    email: 'learner.completed@onlinecourse.local',
    fullName: 'Phạm Thu Hà',
    role: UserRole.LEARNER,
  },
  learnerActive: {
    email: 'learner.active@onlinecourse.local',
    fullName: 'Võ Gia Hưng',
    role: UserRole.LEARNER,
  },
  learnerPro: {
    email: 'learner.pro@onlinecourse.local',
    fullName: 'Đỗ Lan Anh',
    role: UserRole.LEARNER,
  },
} as const;

const DEMO_COURSES = {
  freeFlow: {
    slug: 'intro-to-blockchain',
    title: 'Nhập môn Blockchain',
    description:
      'Khóa học nền tảng cho lộ trình học viên: ghi danh, học bài, làm bài kiểm tra, mua chứng chỉ NFT và xác minh công khai.\n\nSau khóa học bạn sẽ hiểu sổ cái phân tán, hash, smart contract cơ bản và quy trình cấp chứng chỉ NFT trên nền tảng.',
    thumbnailUrl: SEED_COURSE_THUMBNAILS.blockchain,
    price: new Prisma.Decimal(0),
    status: CourseStatus.PUBLISHED,
  },
  paidAnalytics: {
    slug: 'smart-contract-security-masterclass',
    title: 'Chuyên đề Bảo mật Smart Contract',
    description:
      'Khóa học trả phí dùng cho luồng thanh toán, chia doanh thu và chứng chỉ NFT có xác minh cho nhà tuyển dụng.\n\nBao gồm phân tích reentrancy, access control, audit checklist và case study thực tế trên EVM.',
    thumbnailUrl: SEED_COURSE_THUMBNAILS.security,
    price: new Prisma.Decimal(499000),
    status: CourseStatus.PUBLISHED,
  },
  proTierCourse: {
    slug: 'defi-risk-management',
    title: 'Quản trị rủi ro DeFi',
    description:
      'Khóa chuyên sâu dùng cho kịch bản gói Chuyên nghiệp và phân tích doanh thu của giảng viên thứ hai.\n\nTập trung vào rủi ro thanh khoản, oracle, governance attack và quy trình ứng phó sự cố.',
    thumbnailUrl: SEED_COURSE_THUMBNAILS.defi,
    price: new Prisma.Decimal(599000),
    status: CourseStatus.PUBLISHED,
  },
  moderationDraft: {
    slug: 'enterprise-blockchain-governance',
    title: 'Quản trị Blockchain doanh nghiệp',
    description:
      'Khóa học đang nằm trong hàng chờ kiểm duyệt để minh họa quy trình xác minh nội dung dành cho giảng viên chưa có quyền tự duyệt.\n\nNội dung gồm khung quản trị consortium, policy on-chain và mô hình vận hành node doanh nghiệp.',
    thumbnailUrl: SEED_COURSE_THUMBNAILS.enterprise,
    price: new Prisma.Decimal(299000),
    status: CourseStatus.PENDING_REVIEW,
  },
  teacherDraft: {
    slug: 'wallet-security-operations',
    title: 'Vận hành an toàn ví và khóa riêng',
    description:
      'Khóa học bản nháp dành cho giảng viên chuẩn bị nội dung, chưa gửi duyệt để xuất bản.\n\nBao gồm quy trình quản lý seed phrase, phân quyền ví ký và xử lý sự cố lộ khóa.',
    thumbnailUrl: SEED_COURSE_THUMBNAILS.wallet,
    price: new Prisma.Decimal(199000),
    status: CourseStatus.DRAFT,
  },
} as const;

function hashCertificate(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function split(amount: number) {
  const platformFee = Math.round(amount * 0.2);
  const instructorNet = amount - platformFee;
  return {
    grossAmount: new Prisma.Decimal(amount),
    platformFeeAmount: new Prisma.Decimal(platformFee),
    instructorRevenueAmount: new Prisma.Decimal(instructorNet),
  };
}

function employerProof(payload: Prisma.InputJsonObject) {
  const signature = createHmac('sha256', EMPLOYER_PROOF_SECRET)
    .update(JSON.stringify(payload), 'utf8')
    .digest('hex');
  return { payload, signature };
}

async function upsertUser(passwordHash: string, user: (typeof DEMO_USERS)[keyof typeof DEMO_USERS]) {
  return prisma.user.upsert({
    where: { email: user.email },
    update: {
      fullName: user.fullName,
      role: user.role,
      isActive: true,
      passwordHash,
    },
    create: {
      email: user.email,
      fullName: user.fullName,
      passwordHash,
      role: user.role,
      isActive: true,
    },
  });
}

async function upsertCourse(
  teacherId: string,
  course: (typeof DEMO_COURSES)[keyof typeof DEMO_COURSES],
) {
  return prisma.course.upsert({
    where: { slug: course.slug },
    update: {
      title: course.title,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      price: course.price,
      status: course.status,
      teacherId,
    },
    create: {
      title: course.title,
      slug: course.slug,
      description: course.description,
      thumbnailUrl: course.thumbnailUrl,
      price: course.price,
      status: course.status,
      teacherId,
    },
  });
}

async function upsertCertificatePricingTiers() {
  for (const tier of DEFAULT_CERTIFICATE_PRICING) {
    await prisma.certificatePricingTier.upsert({
      where: { tier: tier.tier },
      update: {
        label: tier.label,
        price: new Prisma.Decimal(tier.price),
        currency: tier.currency,
        features: tier.features,
        sortOrder: tier.sortOrder,
        isActive: tier.isActive,
      },
      create: {
        tier: tier.tier,
        label: tier.label,
        price: new Prisma.Decimal(tier.price),
        currency: tier.currency,
        features: tier.features,
        sortOrder: tier.sortOrder,
        isActive: tier.isActive,
      },
    });
  }
}

async function wipeDatabase() {
  await prisma.notification.deleteMany();
  await prisma.courseModerationLog.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.courseReview.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.testSubmission.deleteMany();
  await prisma.answer.deleteMany();
  await prisma.question.deleteMany();
  await prisma.test.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany();
  await prisma.certificatePricingTier.deleteMany();
}

async function seedLessonsAndTests(
  courseSlug: string,
  courseId: string,
  data: {
    lessons: Array<{
      title: string;
      description: string;
      orderIndex: number;
      media?: ReturnType<typeof lessonMedia>;
    }>;
    test: {
      title: string;
      description: string;
      passingScore: number;
      questions: Array<{
        content: string;
        orderIndex: number;
        answers: Array<{ content: string; isCorrect: boolean }>;
      }>;
    };
  },
) {
  for (const lesson of data.lessons) {
    await prisma.lesson.create({
      data: {
        courseId,
        title: lesson.title,
        description: lesson.description,
        orderIndex: lesson.orderIndex,
        assetStatus: lesson.media?.assetStatus ?? LessonAssetStatus.PENDING,
        videoPublicId: lesson.media?.videoPublicId,
        videoUrl: lesson.media?.videoUrl,
        thumbnailUrl: lesson.media?.thumbnailUrl,
        durationSeconds: lesson.media?.durationSeconds,
        format: lesson.media?.format,
        bytes: lesson.media?.bytes,
      },
    });
  }

  await prisma.test.create({
    data: {
      courseId,
      title: data.test.title,
      description: data.test.description,
      passingScore: data.test.passingScore,
      questions: {
        create: data.test.questions.map((question) => ({
          content: question.content,
          orderIndex: question.orderIndex,
          answers: {
            create: question.answers,
          },
        })),
      },
    },
  });
}

async function seedTestSubmissions(courseId: string, userId: string) {
  const test = await prisma.test.findFirst({
    where: { courseId },
    include: {
      questions: {
        include: { answers: true },
        orderBy: { orderIndex: 'asc' },
      },
    },
  });
  if (!test) return;

  const answerMap: Record<string, string> = {};
  let correct = 0;
  for (const question of test.questions) {
    const right = question.answers.find((a) => a.isCorrect) ?? question.answers[0];
    if (right) {
      answerMap[question.id] = right.id;
      if (right.isCorrect) correct += 1;
    }
  }

  const score = Math.round((correct / Math.max(test.questions.length, 1)) * 100);
  const passed = score >= test.passingScore;

  await prisma.testSubmission.create({
    data: {
      testId: test.id,
      userId,
      answers: answerMap,
      score,
      passed,
      submittedAt: new Date('2026-04-28T12:00:00.000Z'),
    },
  });
}

async function main() {
  await wipeDatabase();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const admin = await upsertUser(passwordHash, DEMO_USERS.admin);
  const teacher = await upsertUser(passwordHash, DEMO_USERS.teacher);
  const teacher2 = await upsertUser(passwordHash, DEMO_USERS.teacher2);
  const learnerFresh = await upsertUser(passwordHash, DEMO_USERS.learnerFresh);
  const learnerCompleted = await upsertUser(passwordHash, DEMO_USERS.learnerCompleted);
  const learnerActive = await upsertUser(passwordHash, DEMO_USERS.learnerActive);
  const learnerPro = await upsertUser(passwordHash, DEMO_USERS.learnerPro);
  await upsertCertificatePricingTiers();

  await prisma.user.update({
    where: { id: teacher.id },
    data: {
      isInstructorVerified: true,
      autoApproveCourses: false,
      instructorVerificationNote:
        'Đã kiểm tra hồ sơ giảng viên, kinh nghiệm thực chiến và mẫu nội dung. Khóa học vẫn yêu cầu kiểm duyệt thủ công.',
      instructorVerifiedAt: new Date('2026-04-20T08:00:00.000Z'),
      instructorVerifiedById: admin.id,
    },
  });

  await prisma.user.update({
    where: { id: teacher2.id },
    data: {
      isInstructorVerified: true,
      autoApproveCourses: true,
      instructorVerificationNote:
        'Giảng viên đối tác đã qua xác minh và được cấp quyền tự duyệt cho các khóa học mới.',
      instructorVerifiedAt: new Date('2026-04-18T08:00:00.000Z'),
      instructorVerifiedById: admin.id,
    },
  });

  const freeFlowCourse = await upsertCourse(teacher.id, DEMO_COURSES.freeFlow);
  const paidAnalyticsCourse = await upsertCourse(teacher.id, DEMO_COURSES.paidAnalytics);
  const proTierCourse = await upsertCourse(teacher2.id, DEMO_COURSES.proTierCourse);
  const moderationDraftCourse = await upsertCourse(teacher.id, DEMO_COURSES.moderationDraft);
  const teacherDraftCourse = await upsertCourse(teacher.id, DEMO_COURSES.teacherDraft);

  await seedLessonsAndTests(DEMO_COURSES.freeFlow.slug, freeFlowCourse.id, {
    lessons: [
      {
        title: 'Blockchain là gì?',
        description: 'Khái niệm cốt lõi, sổ cái phân tán, block và tính bất biến.',
        orderIndex: 1,
        media: lessonMedia(DEMO_COURSES.freeFlow.slug, 1, SEED_VIDEOS.blaze),
      },
      {
        title: 'Cách xác minh chứng chỉ NFT',
        description:
          'Hash dữ liệu, NFT không thể chuyển nhượng, bằng chứng công khai và xác minh cho nhà tuyển dụng.',
        orderIndex: 2,
        media: lessonMedia(DEMO_COURSES.freeFlow.slug, 2, SEED_VIDEOS.escapes),
      },
      {
        title: 'Demo thực hành: đọc block explorer',
        description: 'Hướng dẫn tra cứu giao dịch, hash và xác minh metadata off-chain/on-chain.',
        orderIndex: 3,
        media: lessonMedia(DEMO_COURSES.freeFlow.slug, 3, SEED_VIDEOS.fun),
      },
    ],
    test: {
      title: 'Bài kiểm tra nền tảng blockchain',
      description: 'Bài kiểm tra ngắn giúp xác nhận hoàn thành khóa học nền tảng.',
      passingScore: 70,
      questions: [
        {
          content: 'Blockchain được mô tả đúng nhất là gì?',
          orderIndex: 1,
          answers: [
            { content: 'Một bảng tính cục bộ có thể chỉnh sửa', isCorrect: false },
            { content: 'Một sổ cái phân tán gồm các block liên kết', isCorrect: true },
            { content: 'Một giao thức phát video trực tuyến', isCorrect: false },
          ],
        },
        {
          content: 'Vì sao cần lưu hash chứng chỉ lên on-chain?',
          orderIndex: 2,
          answers: [
            { content: 'Để xác minh mà không lộ dữ liệu cá nhân', isCorrect: true },
            { content: 'Để thay thế toàn bộ cơ sở dữ liệu off-chain', isCorrect: false },
            { content: 'Để không cần cấp mã chứng chỉ', isCorrect: false },
          ],
        },
      ],
    },
  });

  await seedLessonsAndTests(DEMO_COURSES.paidAnalytics.slug, paidAnalyticsCourse.id, {
    lessons: [
      {
        title: 'Rủi ro Solidity thường gặp',
        description: 'Reentrancy, kiểm soát truy cập và các mẫu nâng cấp an toàn.',
        orderIndex: 1,
        media: lessonMedia(DEMO_COURSES.paidAnalytics.slug, 1, SEED_VIDEOS.joyrides),
      },
      {
        title: 'Sổ cái hoa hồng và tín hiệu bằng chứng',
        description: 'Sử dụng dữ liệu thanh toán và chứng chỉ cho phân tích kinh doanh.',
        orderIndex: 2,
        media: lessonMedia(DEMO_COURSES.paidAnalytics.slug, 2, SEED_VIDEOS.meltdowns),
      },
      {
        title: 'Workshop: audit checklist trước mainnet',
        description: 'Quy trình review contract, test coverage và bàn giao cho team vận hành.',
        orderIndex: 3,
        media: lessonMedia(DEMO_COURSES.paidAnalytics.slug, 3, SEED_VIDEOS.sintel),
      },
    ],
    test: {
      title: 'Bài kiểm tra chốt chuyên đề bảo mật',
      description: 'Bài kiểm tra tổng kết phục vụ phân tích chất lượng học viên.',
      passingScore: 80,
      questions: [
        {
          content: 'Mục tiêu chính của kiểm soát truy cập trong smart contract là gì?',
          orderIndex: 1,
          answers: [
            { content: 'Giới hạn thao tác đặc quyền cho vai trò được cấp phép', isCorrect: true },
            { content: 'Nén kích thước block blockchain', isCorrect: false },
            { content: 'Thay thế cổng thanh toán', isCorrect: false },
          ],
        },
      ],
    },
  });

  await seedLessonsAndTests(DEMO_COURSES.proTierCourse.slug, proTierCourse.id, {
    lessons: [
      {
        title: 'Phân loại rủi ro giao thức',
        description: 'Rủi ro thanh khoản, rủi ro oracle và chiếm quyền quản trị.',
        orderIndex: 1,
        media: lessonMedia(DEMO_COURSES.proTierCourse.slug, 1, SEED_VIDEOS.elephantsDream),
      },
      {
        title: 'Ứng phó sự cố và báo cáo hậu kiểm',
        description: 'Cách đội ngũ tạo bằng chứng vận hành sau sự cố.',
        orderIndex: 2,
        media: lessonMedia(DEMO_COURSES.proTierCourse.slug, 2, SEED_VIDEOS.fun),
      },
    ],
    test: {
      title: 'Bài kiểm tra vận hành DeFi',
      description: 'Bài kiểm tra vận hành phục vụ kịch bản chứng chỉ NFT gói Chuyên nghiệp.',
      passingScore: 75,
      questions: [
        {
          content: 'Thao túng oracle là gì?',
          orderIndex: 1,
          answers: [
            { content: 'Can thiệp giả tạo vào nguồn giá bên ngoài', isCorrect: true },
            { content: 'Lỗi bộ nhớ đệm của trình duyệt', isCorrect: false },
            { content: 'Chiến lược migration SQL', isCorrect: false },
          ],
        },
      ],
    },
  });

  await seedLessonsAndTests(DEMO_COURSES.moderationDraft.slug, moderationDraftCourse.id, {
    lessons: [
      {
        title: 'Tổng quan quản trị blockchain doanh nghiệp',
        description: 'Mô hình consortium, phân quyền node và chính sách on-chain/off-chain.',
        orderIndex: 1,
        media: lessonMedia(DEMO_COURSES.moderationDraft.slug, 1, SEED_VIDEOS.blaze),
      },
      {
        title: 'Bài học chờ giảng viên upload video',
        description: 'Minh họa trạng thái PENDING — giảng viên sẽ bổ sung video trước khi xuất bản.',
        orderIndex: 2,
      },
    ],
    test: {
      title: 'Bài kiểm tra dự thảo (chưa công bố)',
      description: 'Bản nháp bài kiểm tra cho khóa học đang chờ kiểm duyệt.',
      passingScore: 70,
      questions: [
        {
          content: 'Consortium blockchain phù hợp khi nào?',
          orderIndex: 1,
          answers: [
            { content: 'Khi nhiều tổ chức cần chia sẻ sổ cái với quyền riêng', isCorrect: true },
            { content: 'Khi không cần kiểm soát truy cập', isCorrect: false },
            { content: 'Khi chỉ có một người dùng duy nhất', isCorrect: false },
          ],
        },
      ],
    },
  });

  await seedLessonsAndTests(DEMO_COURSES.teacherDraft.slug, teacherDraftCourse.id, {
    lessons: [
      {
        title: 'Chuẩn bị ví lạnh cho đội vận hành',
        description: 'Thiết lập quy trình lưu trữ khóa riêng, phân tách vai trò ký và biên bản bàn giao.',
        orderIndex: 1,
      },
      {
        title: 'Checklist phản ứng sự cố khóa riêng',
        description: 'Quy trình cô lập ví, xoay khóa và thông báo nội bộ khi phát hiện rủi ro.',
        orderIndex: 2,
      },
    ],
    test: {
      title: 'Bài kiểm tra bản nháp về vận hành ví',
      description: 'Bộ câu hỏi nội bộ trước khi khóa học được gửi duyệt.',
      passingScore: 70,
      questions: [
        {
          content: 'Nguyên tắc quan trọng nhất khi lưu trữ seed phrase là gì?',
          orderIndex: 1,
          answers: [
            { content: 'Phân quyền truy cập và lưu ngoại tuyến an toàn', isCorrect: true },
            { content: 'Lưu trong file text dùng chung cho cả nhóm', isCorrect: false },
            { content: 'Gửi qua email để tiện tra cứu', isCorrect: false },
          ],
        },
      ],
    },
  });

  await prisma.enrollment.createMany({
    data: [
      {
        userId: learnerCompleted.id,
        courseId: paidAnalyticsCourse.id,
        status: EnrollmentStatus.COMPLETED,
        progress: 100,
        enrolledAt: new Date('2026-04-25T08:00:00.000Z'),
        completedAt: new Date('2026-04-26T10:30:00.000Z'),
      },
      {
        userId: learnerActive.id,
        courseId: freeFlowCourse.id,
        status: EnrollmentStatus.COMPLETED,
        progress: 100,
        enrolledAt: new Date('2026-04-28T09:00:00.000Z'),
        completedAt: new Date('2026-04-29T09:00:00.000Z'),
      },
      {
        userId: learnerPro.id,
        courseId: proTierCourse.id,
        status: EnrollmentStatus.COMPLETED,
        progress: 100,
        enrolledAt: new Date('2026-04-20T08:00:00.000Z'),
        completedAt: new Date('2026-04-22T10:30:00.000Z'),
      },
    ],
  });

  await seedTestSubmissions(freeFlowCourse.id, learnerActive.id);
  await seedTestSubmissions(paidAnalyticsCourse.id, learnerCompleted.id);
  await seedTestSubmissions(proTierCourse.id, learnerPro.id);

  const paidCourseSplit = split(499000);
  const standardCertSplit = split(99000);
  const proCertSplit = split(199000);
  const employerCertSplit = split(299000);

  const paidCoursePayment = await prisma.payment.create({
    data: {
      userId: learnerCompleted.id,
      courseId: paidAnalyticsCourse.id,
      amount: new Prisma.Decimal(499000),
      grossAmount: paidCourseSplit.grossAmount,
      platformFeeAmount: paidCourseSplit.platformFeeAmount,
      instructorRevenueAmount: paidCourseSplit.instructorRevenueAmount,
      currency: 'VND',
      status: PaymentStatus.PAID,
      paymentType: PaymentType.COURSE_PURCHASE,
      reference: 'PMT-COURSE-DEMO-001',
      paidAt: new Date('2026-04-25T08:05:00.000Z'),
    },
  });

  const certPaymentEmployer = await prisma.payment.create({
    data: {
      userId: learnerCompleted.id,
      courseId: paidAnalyticsCourse.id,
      amount: new Prisma.Decimal(299000),
      grossAmount: employerCertSplit.grossAmount,
      platformFeeAmount: employerCertSplit.platformFeeAmount,
      instructorRevenueAmount: employerCertSplit.instructorRevenueAmount,
      currency: 'VND',
      status: PaymentStatus.PAID,
      paymentType: PaymentType.CERTIFICATE_NFT,
      certificateTier: CertificateTier.EMPLOYER_VERIFY,
      walletAddress: '0x8ba1f109551bD432803012645Ac136ddd64DBA72',
      nftTokenId: '1',
      nftContractAddress: CERTIFICATE_CONTRACT_ADDRESS,
      reference: 'PMT-CERT-DEMO-EMPLOYER-001',
      paidAt: new Date('2026-04-26T10:40:00.000Z'),
    },
  });

  const certPaymentStandard = await prisma.payment.create({
    data: {
      userId: learnerActive.id,
      courseId: freeFlowCourse.id,
      amount: new Prisma.Decimal(99000),
      grossAmount: standardCertSplit.grossAmount,
      platformFeeAmount: standardCertSplit.platformFeeAmount,
      instructorRevenueAmount: standardCertSplit.instructorRevenueAmount,
      currency: 'VND',
      status: PaymentStatus.PAID,
      paymentType: PaymentType.CERTIFICATE_NFT,
      certificateTier: CertificateTier.STANDARD,
      walletAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      nftTokenId: '2',
      nftContractAddress: CERTIFICATE_CONTRACT_ADDRESS,
      reference: 'PMT-CERT-DEMO-STANDARD-001',
      paidAt: new Date('2026-04-29T10:00:00.000Z'),
    },
  });

  const certPaymentPro = await prisma.payment.create({
    data: {
      userId: learnerPro.id,
      courseId: proTierCourse.id,
      amount: new Prisma.Decimal(199000),
      grossAmount: proCertSplit.grossAmount,
      platformFeeAmount: proCertSplit.platformFeeAmount,
      instructorRevenueAmount: proCertSplit.instructorRevenueAmount,
      currency: 'VND',
      status: PaymentStatus.PAID,
      paymentType: PaymentType.CERTIFICATE_NFT,
      certificateTier: CertificateTier.PRO,
      walletAddress: '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc',
      nftTokenId: '3',
      nftContractAddress: CERTIFICATE_CONTRACT_ADDRESS,
      reference: 'PMT-CERT-DEMO-PRO-001',
      paidAt: new Date('2026-04-22T10:45:00.000Z'),
    },
  });

  const issuedAtEmployer = new Date('2026-04-26T10:45:00.000Z');
  const employerCode = 'CERT-NFT-EMPLOYER-001';
  const employerHash = hashCertificate(
    JSON.stringify({
      userId: learnerCompleted.id,
      courseId: paidAnalyticsCourse.id,
      certificateCode: employerCode,
      tier: CertificateTier.EMPLOYER_VERIFY,
      walletAddress: certPaymentEmployer.walletAddress,
      issuedAt: issuedAtEmployer.toISOString(),
    }),
  );
  const employerProofPayload: Prisma.InputJsonObject = {
    certificateCode: employerCode,
    hash: employerHash,
    tier: CertificateTier.EMPLOYER_VERIFY,
    issuedAt: issuedAtEmployer.toISOString(),
    learnerName: learnerCompleted.fullName,
    learnerEmail: learnerCompleted.email,
    courseTitle: paidAnalyticsCourse.title,
    walletAddress: certPaymentEmployer.walletAddress,
    tokenId: certPaymentEmployer.nftTokenId,
    issuer: 'nen-tang-onlinecourse',
  };
  const employerSigned = employerProof(employerProofPayload);

  await prisma.certificate.create({
    data: {
      userId: learnerCompleted.id,
      courseId: paidAnalyticsCourse.id,
      paymentId: certPaymentEmployer.id,
      certificateCode: employerCode,
      hash: employerHash,
      txHash: `0x${'1'.repeat(64)}`,
      status: CertificateStatus.ISSUED,
      tier: CertificateTier.EMPLOYER_VERIFY,
      walletAddress: certPaymentEmployer.walletAddress,
      tokenId: certPaymentEmployer.nftTokenId,
      metadataUri: `http://localhost:3000/certificates/verify/hash/${employerHash}`,
      nftContractAddress: CERTIFICATE_CONTRACT_ADDRESS,
      employerProofPayload: employerSigned.payload,
      employerProofSignature: employerSigned.signature,
      issuedAt: issuedAtEmployer,
    },
  });

  const issuedAtStandard = new Date('2026-04-29T10:05:00.000Z');
  const standardCode = 'CERT-NFT-STANDARD-001';
  const standardHash = hashCertificate(
    JSON.stringify({
      userId: learnerActive.id,
      courseId: freeFlowCourse.id,
      certificateCode: standardCode,
      tier: CertificateTier.STANDARD,
      walletAddress: certPaymentStandard.walletAddress,
      issuedAt: issuedAtStandard.toISOString(),
    }),
  );

  await prisma.certificate.create({
    data: {
      userId: learnerActive.id,
      courseId: freeFlowCourse.id,
      paymentId: certPaymentStandard.id,
      certificateCode: standardCode,
      hash: standardHash,
      txHash: `0x${'2'.repeat(64)}`,
      status: CertificateStatus.ISSUED,
      tier: CertificateTier.STANDARD,
      walletAddress: certPaymentStandard.walletAddress,
      tokenId: certPaymentStandard.nftTokenId,
      metadataUri: `http://localhost:3000/certificates/verify/hash/${standardHash}`,
      nftContractAddress: CERTIFICATE_CONTRACT_ADDRESS,
      issuedAt: issuedAtStandard,
    },
  });

  const issuedAtPro = new Date('2026-04-22T10:50:00.000Z');
  const proCode = 'CERT-NFT-PRO-001';
  const proHash = hashCertificate(
    JSON.stringify({
      userId: learnerPro.id,
      courseId: proTierCourse.id,
      certificateCode: proCode,
      tier: CertificateTier.PRO,
      walletAddress: certPaymentPro.walletAddress,
      issuedAt: issuedAtPro.toISOString(),
    }),
  );

  await prisma.certificate.create({
    data: {
      userId: learnerPro.id,
      courseId: proTierCourse.id,
      paymentId: certPaymentPro.id,
      certificateCode: proCode,
      hash: proHash,
      txHash: `0x${'3'.repeat(64)}`,
      status: CertificateStatus.ISSUED,
      tier: CertificateTier.PRO,
      walletAddress: certPaymentPro.walletAddress,
      tokenId: certPaymentPro.nftTokenId,
      metadataUri: `http://localhost:3000/certificates/verify/hash/${proHash}`,
      nftContractAddress: CERTIFICATE_CONTRACT_ADDRESS,
      issuedAt: issuedAtPro,
    },
  });

  await prisma.courseReview.createMany({
    data: [
      {
        userId: learnerCompleted.id,
        courseId: paidAnalyticsCourse.id,
        rating: 5,
        contentRating: 5,
        instructorRating: 5,
        comment: 'Nội dung thực tế, dễ áp dụng cho phân tích doanh thu và xác minh nhà tuyển dụng.',
      },
      {
        userId: learnerActive.id,
        courseId: freeFlowCourse.id,
        rating: 4,
        contentRating: 4,
        instructorRating: 5,
        comment: 'Lộ trình học và mua chứng chỉ NFT rõ ràng, trải nghiệm mượt.',
      },
      {
        userId: learnerPro.id,
        courseId: proTierCourse.id,
        rating: 5,
        contentRating: 5,
        instructorRating: 5,
        comment: 'Nội dung gói Chuyên nghiệp phù hợp với nhu cầu ứng tuyển thực tế.',
      },
    ],
  });

  await prisma.wishlistItem.createMany({
    data: [
      { userId: learnerFresh.id, courseId: paidAnalyticsCourse.id },
      { userId: learnerFresh.id, courseId: proTierCourse.id },
      { userId: learnerActive.id, courseId: proTierCourse.id },
    ],
  });

  await prisma.courseModerationLog.createMany({
    data: [
      {
        courseId: paidAnalyticsCourse.id,
        actorUserId: admin.id,
        fromStatus: CourseStatus.DRAFT,
        toStatus: CourseStatus.PUBLISHED,
        actionSource: CourseModerationActionSource.ADMIN_APPROVE,
        note: 'Đã duyệt làm khóa học trả phí trên sàn, đủ điều kiện bán kèm chứng chỉ NFT.',
        createdAt: new Date('2026-04-24T15:00:00.000Z'),
      },
      {
        courseId: proTierCourse.id,
        actorUserId: teacher2.id,
        fromStatus: CourseStatus.DRAFT,
        toStatus: CourseStatus.PUBLISHED,
        actionSource: CourseModerationActionSource.AUTO_APPROVE,
        note: 'Giảng viên đã xác thực và được bật tự duyệt nên khóa học được xuất bản ngay.',
        createdAt: new Date('2026-04-20T09:00:00.000Z'),
      },
      {
        courseId: moderationDraftCourse.id,
        actorUserId: teacher.id,
        fromStatus: CourseStatus.DRAFT,
        toStatus: CourseStatus.PENDING_REVIEW,
        actionSource: CourseModerationActionSource.TEACHER_SUBMIT,
        note: 'Giảng viên gửi khóa học lên hàng chờ kiểm duyệt lần đầu.',
        createdAt: new Date('2026-04-22T09:00:00.000Z'),
      },
      {
        courseId: moderationDraftCourse.id,
        actorUserId: admin.id,
        fromStatus: CourseStatus.PENDING_REVIEW,
        toStatus: CourseStatus.DRAFT,
        actionSource: CourseModerationActionSource.ADMIN_REJECT,
        note: 'Cần bổ sung dẫn chứng thực tế và làm rõ phần mô tả bài học.',
        createdAt: new Date('2026-04-22T15:00:00.000Z'),
      },
      {
        courseId: moderationDraftCourse.id,
        actorUserId: teacher.id,
        fromStatus: CourseStatus.DRAFT,
        toStatus: CourseStatus.PENDING_REVIEW,
        actionSource: CourseModerationActionSource.CONTENT_REVIEW_RESUBMIT,
        note: 'Giảng viên đã cập nhật mô tả và gửi duyệt lại nội dung khóa học.',
        createdAt: new Date('2026-05-01T09:30:00.000Z'),
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: learnerCompleted.id,
        type: NotificationType.PAYMENT_SUCCEEDED,
        title: 'Thanh toán khóa học thành công',
        body: `Bạn đã mua thành công khóa "${paidAnalyticsCourse.title}". Bắt đầu học ngay.`,
        data: { courseId: paidAnalyticsCourse.id, courseSlug: paidAnalyticsCourse.slug },
        createdAt: new Date('2026-04-25T08:06:00.000Z'),
      },
      {
        userId: admin.id,
        type: NotificationType.COURSE_SUBMITTED_FOR_REVIEW,
        title: 'Khóa học mới cần kiểm duyệt',
        body: `${teacher.fullName} đã gửi khóa học "${moderationDraftCourse.title}" để kiểm duyệt.`,
        data: { courseId: moderationDraftCourse.id, courseSlug: moderationDraftCourse.slug },
        createdAt: new Date('2026-05-01T09:31:00.000Z'),
      },
      {
        userId: teacher.id,
        type: NotificationType.COURSE_REJECTED,
        title: 'Khóa học cần chỉnh sửa trước khi duyệt lại',
        body: `Khóa học "${moderationDraftCourse.title}" đã được trả về bản nháp. Ghi chú: Cần bổ sung dẫn chứng thực tế và làm rõ phần mô tả bài học.`,
        data: { courseId: moderationDraftCourse.id, courseSlug: moderationDraftCourse.slug },
        createdAt: new Date('2026-04-22T15:05:00.000Z'),
      },
      {
        userId: teacher.id,
        type: NotificationType.INSTRUCTOR_VERIFIED,
        title: 'Tài khoản giảng viên đã được xác thực',
        body: 'Hồ sơ giảng viên của bạn đã được xác thực. Các khóa học mới vẫn sẽ qua bước kiểm duyệt thủ công.',
        data: { autoApproveCourses: false },
        createdAt: new Date('2026-04-20T08:05:00.000Z'),
      },
      {
        userId: teacher2.id,
        type: NotificationType.INSTRUCTOR_VERIFIED,
        title: 'Tài khoản giảng viên đã được xác thực',
        body: 'Hồ sơ giảng viên của bạn đã được xác thực và quyền tự duyệt khóa học đã được bật.',
        data: { autoApproveCourses: true },
        createdAt: new Date('2026-04-18T08:05:00.000Z'),
      },
      {
        userId: learnerCompleted.id,
        type: NotificationType.CERTIFICATE_ISSUED,
        title: 'Chứng chỉ NFT đã được cấp',
        body: `Chứng chỉ ${employerCode} (gói Xác minh nhà tuyển dụng) đã sẵn sàng.`,
        data: { certificateCode: employerCode, courseId: paidAnalyticsCourse.id },
        createdAt: issuedAtEmployer,
      },
      {
        userId: learnerActive.id,
        type: NotificationType.CERTIFICATE_ISSUED,
        title: 'Chứng chỉ NFT đã được cấp',
        body: `Chứng chỉ ${standardCode} đã được mint vào ví của bạn.`,
        data: { certificateCode: standardCode, courseId: freeFlowCourse.id },
        createdAt: issuedAtStandard,
      },
      {
        userId: teacher.id,
        type: NotificationType.REVIEW_RECEIVED,
        title: 'Học viên đã đánh giá khóa học',
        body: `${learnerActive.fullName} đã đánh giá "${freeFlowCourse.title}" với nội dung 4/5 và giảng viên 5/5.`,
        data: { courseId: freeFlowCourse.id, rating: 4, contentRating: 4, instructorRating: 5 },
        createdAt: new Date('2026-04-29T11:00:00.000Z'),
      },
      {
        userId: teacher2.id,
        type: NotificationType.REVIEW_RECEIVED,
        title: 'Học viên đã đánh giá khóa học',
        body: `${learnerPro.fullName} đã đánh giá "${proTierCourse.title}" với nội dung 5/5 và giảng viên 5/5.`,
        data: { courseId: proTierCourse.id, rating: 5, contentRating: 5, instructorRating: 5 },
        createdAt: new Date('2026-04-23T09:00:00.000Z'),
      },
      {
        userId: learnerFresh.id,
        type: NotificationType.PAYMENT_SUCCEEDED,
        title: 'Chào mừng đến với sàn khóa học',
        body: 'Tài khoản của bạn đã sẵn sàng. Khám phá khóa học và bắt đầu học ngay hôm nay.',
        data: { onboarding: true },
        createdAt: new Date('2026-05-01T07:00:00.000Z'),
      },
    ],
  });

  void paidCoursePayment;

  // eslint-disable-next-line no-console
  console.log('Seed dữ liệu sàn khóa học NFT đã hoàn tất', {
    password: DEMO_PASSWORD,
    accounts: {
      admin: admin.email,
      teacher: teacher.email,
      teacher2: teacher2.email,
      learnerFresh: learnerFresh.email,
      learnerCompleted: learnerCompleted.email,
      learnerActive: learnerActive.email,
      learnerPro: learnerPro.email,
    },
    courses: {
      freeFlow: freeFlowCourse.slug,
      paidAnalytics: paidAnalyticsCourse.slug,
      proTierCourse: proTierCourse.slug,
      moderationDraft: moderationDraftCourse.slug,
    },
    certificateGoiSeeded: ['STANDARD', 'PRO', 'EMPLOYER_VERIFY'],
    media: {
      courseThumbnails: 5,
      lessonVideosReady: 'Tất cả bài published có video + poster nội bộ; khóa draft có 1 bài chờ upload',
      videoSource: 'Google sample bucket + SVG poster/thumbnails nội bộ',
    },
  });
}

main()
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
