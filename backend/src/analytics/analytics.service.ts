import { Injectable } from '@nestjs/common';
import { CertificateStatus, CourseStatus, EnrollmentStatus, PaymentStatus, PaymentType, UserRole } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

export interface RevenueBucket {
  paidOrders: number;
  gross: string;
  platformFee: string;
  instructorNet: string;
}

function emptyRevenueBucket(): RevenueBucket {
  return { paidOrders: 0, gross: '0', platformFee: '0', instructorNet: '0' };
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async teacherOverview(viewer: { id: string; role: UserRole }) {
    const courseWhere = viewer.role === UserRole.ADMIN ? {} : { teacherId: viewer.id };
    const courses = await this.prisma.course.findMany({
      where: courseWhere,
      select: { id: true, title: true, status: true, price: true },
      orderBy: { createdAt: 'desc' },
    });
    const courseIds = courses.map((course) => course.id);

    const [enrollments, paymentGroups, certificates, reviewAgg, submissions] = await Promise.all([
      this.prisma.enrollment.groupBy({
        by: ['status'],
        where: { courseId: { in: courseIds } },
        _count: { _all: true },
      }),
      this.prisma.payment.groupBy({
        by: ['paymentType'],
        where: { courseId: { in: courseIds }, status: PaymentStatus.PAID },
        _count: { _all: true },
        _sum: {
          grossAmount: true,
          platformFeeAmount: true,
          instructorRevenueAmount: true,
        },
      }),
      this.prisma.certificate.count({
        where: { courseId: { in: courseIds }, status: CertificateStatus.ISSUED },
      }),
      this.prisma.courseReview.aggregate({
        where: { courseId: { in: courseIds } },
        _avg: { rating: true, contentRating: true, instructorRating: true },
        _count: { rating: true },
      }),
      this.prisma.testSubmission.aggregate({
        where: { test: { courseId: { in: courseIds } } },
        _avg: { score: true },
        _count: { _all: true },
      }),
    ]);

    const enrollmentCounts = Object.fromEntries(
      enrollments.map((item) => [item.status, item._count._all]),
    ) as Partial<Record<EnrollmentStatus, number>>;

    const courseRevenue = paymentGroups.find((item) => item.paymentType === PaymentType.COURSE_PURCHASE);
    const certificateRevenue = paymentGroups.find(
      (item) => item.paymentType === PaymentType.CERTIFICATE_NFT,
    );

    const courseBucket: RevenueBucket = courseRevenue
      ? {
          paidOrders: courseRevenue._count._all,
          gross: courseRevenue._sum.grossAmount?.toString() ?? '0',
          platformFee: courseRevenue._sum.platformFeeAmount?.toString() ?? '0',
          instructorNet: courseRevenue._sum.instructorRevenueAmount?.toString() ?? '0',
        }
      : emptyRevenueBucket();

    const certificateBucket: RevenueBucket = certificateRevenue
      ? {
          paidOrders: certificateRevenue._count._all,
          gross: certificateRevenue._sum.grossAmount?.toString() ?? '0',
          platformFee: certificateRevenue._sum.platformFeeAmount?.toString() ?? '0',
          instructorNet: certificateRevenue._sum.instructorRevenueAmount?.toString() ?? '0',
        }
      : emptyRevenueBucket();

    const totalPaidOrders = courseBucket.paidOrders + certificateBucket.paidOrders;
    const totalGross = Number(courseBucket.gross) + Number(certificateBucket.gross);
    const totalPlatformFee = Number(courseBucket.platformFee) + Number(certificateBucket.platformFee);
    const totalInstructorNet = Number(courseBucket.instructorNet) + Number(certificateBucket.instructorNet);
    const averageContentRating = reviewAgg._avg.contentRating ?? 0;
    const averageInstructorRating = reviewAgg._avg.instructorRating ?? 0;

    return {
      courses: {
        total: courses.length,
        published: courses.filter((course) => course.status === CourseStatus.PUBLISHED).length,
        pendingReview: courses.filter((course) => course.status === CourseStatus.PENDING_REVIEW).length,
        draft: courses.filter((course) => course.status === CourseStatus.DRAFT).length,
        archived: courses.filter((course) => course.status === CourseStatus.ARCHIVED).length,
      },
      enrollments: {
        total: enrollments.reduce((sum, item) => sum + item._count._all, 0),
        active: enrollmentCounts.ACTIVE ?? 0,
        completed: enrollmentCounts.COMPLETED ?? 0,
        cancelled: enrollmentCounts.CANCELLED ?? 0,
      },
      revenue: {
        paidOrders: totalPaidOrders,
        gross: String(totalGross),
        platformFee: String(totalPlatformFee),
        instructorNet: String(totalInstructorNet),
        amount: String(totalInstructorNet),
        currency: 'VND',
        breakdown: {
          course: courseBucket,
          certificate: certificateBucket,
        },
      },
      certificates: { issued: certificates },
      reviews: {
        averageRating: (averageContentRating + averageInstructorRating) / 2,
        averageContentRating,
        averageInstructorRating,
        totalReviews: reviewAgg._count.rating,
      },
      tests: {
        submissions: submissions._count._all,
        averageScore: submissions._avg.score ?? 0,
      },
      recentCourses: courses.slice(0, 8),
    };
  }

  async courseAnalytics(courseId: string, viewer: { id: string; role: UserRole }) {
    const course = await this.prisma.course.findFirst({
      where: viewer.role === UserRole.ADMIN ? { id: courseId } : { id: courseId, teacherId: viewer.id },
      select: { id: true, title: true, status: true, price: true },
    });
    if (!course) return null;

    const [enrollments, paymentGroups, certificates, reviews, tests] = await Promise.all([
      this.prisma.enrollment.groupBy({
        by: ['status'],
        where: { courseId },
        _count: { _all: true },
        _avg: { progress: true },
      }),
      this.prisma.payment.groupBy({
        by: ['paymentType'],
        where: { courseId, status: PaymentStatus.PAID },
        _count: { _all: true },
        _sum: {
          grossAmount: true,
          platformFeeAmount: true,
          instructorRevenueAmount: true,
        },
      }),
      this.prisma.certificate.count({ where: { courseId, status: CertificateStatus.ISSUED } }),
      this.prisma.courseReview.aggregate({
        where: { courseId },
        _avg: { rating: true, contentRating: true, instructorRating: true },
        _count: { rating: true },
      }),
      this.prisma.test.findMany({
        where: { courseId },
        select: {
          id: true,
          title: true,
          passingScore: true,
          submissions: { select: { score: true, passed: true } },
        },
      }),
    ]);

    const courseRevenue = paymentGroups.find((item) => item.paymentType === PaymentType.COURSE_PURCHASE);
    const certificateRevenue = paymentGroups.find(
      (item) => item.paymentType === PaymentType.CERTIFICATE_NFT,
    );

    const courseGross = Number(courseRevenue?._sum.grossAmount?.toString() ?? '0');
    const certGross = Number(certificateRevenue?._sum.grossAmount?.toString() ?? '0');
    const coursePlatform = Number(courseRevenue?._sum.platformFeeAmount?.toString() ?? '0');
    const certPlatform = Number(certificateRevenue?._sum.platformFeeAmount?.toString() ?? '0');
    const courseNet = Number(courseRevenue?._sum.instructorRevenueAmount?.toString() ?? '0');
    const certNet = Number(certificateRevenue?._sum.instructorRevenueAmount?.toString() ?? '0');
    const averageContentRating = reviews._avg.contentRating ?? 0;
    const averageInstructorRating = reviews._avg.instructorRating ?? 0;

    return {
      course,
      enrollments,
      revenue: {
        paidOrders: (courseRevenue?._count._all ?? 0) + (certificateRevenue?._count._all ?? 0),
        gross: String(courseGross + certGross),
        platformFee: String(coursePlatform + certPlatform),
        instructorNet: String(courseNet + certNet),
        currency: 'VND',
        breakdown: {
          course: {
            paidOrders: courseRevenue?._count._all ?? 0,
            gross: String(courseGross),
            platformFee: String(coursePlatform),
            instructorNet: String(courseNet),
          },
          certificate: {
            paidOrders: certificateRevenue?._count._all ?? 0,
            gross: String(certGross),
            platformFee: String(certPlatform),
            instructorNet: String(certNet),
          },
        },
      },
      certificates: { issued: certificates },
      reviews: {
        averageRating: (averageContentRating + averageInstructorRating) / 2,
        averageContentRating,
        averageInstructorRating,
        totalReviews: reviews._count.rating,
      },
      tests: tests.map((test) => ({
        id: test.id,
        title: test.title,
        passingScore: test.passingScore,
        submissions: test.submissions.length,
        passed: test.submissions.filter((submission) => submission.passed).length,
        averageScore: test.submissions.length
          ? Math.round(test.submissions.reduce((sum, item) => sum + item.score, 0) / test.submissions.length)
          : 0,
      })),
    };
  }
}
