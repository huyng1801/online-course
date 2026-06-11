import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  CertificateStatus,
  CourseModerationActionSource,
  CourseStatus,
  EnrollmentStatus,
  NotificationType,
  PaymentStatus,
  PaymentType,
  Prisma,
  UserRole,
} from '@prisma/client';

import { normaliseTierFeatures } from '../certificates/certificate-pricing';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';

import { CreateCertificatePricingTierDto } from './dto/create-certificate-pricing-tier.dto';
import { UpdateCertificatePricingTierDto } from './dto/update-certificate-pricing-tier.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly usersService: UsersService,
  ) {}

  async getOverview() {
    const [
      userByRole,
      courseByStatus,
      enrollmentByStatus,
      totalCertificates,
      issuedCertificates,
      totalPayments,
      paidPayments,
      revenueByType,
      verifiedTeachers,
      autoApprovedTeachers,
    ] = await Promise.all([
      this.prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
      this.prisma.course.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.enrollment.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.certificate.count(),
      this.prisma.certificate.count({ where: { status: CertificateStatus.ISSUED } }),
      this.prisma.payment.count(),
      this.prisma.payment.count({ where: { status: PaymentStatus.PAID } }),
      this.prisma.payment.groupBy({
        by: ['paymentType'],
        where: { status: PaymentStatus.PAID },
        _count: { _all: true },
        _sum: {
          grossAmount: true,
          platformFeeAmount: true,
          instructorRevenueAmount: true,
        },
      }),
      this.prisma.user.count({
        where: { role: UserRole.TEACHER, isInstructorVerified: true },
      }),
      this.prisma.user.count({
        where: { role: UserRole.TEACHER, isInstructorVerified: true, autoApproveCourses: true },
      }),
    ]);

    const users = {
      total: userByRole.reduce((sum, item) => sum + item._count._all, 0),
      learners: userByRole.find((item) => item.role === UserRole.LEARNER)?._count._all ?? 0,
      teachers: userByRole.find((item) => item.role === UserRole.TEACHER)?._count._all ?? 0,
      admins: userByRole.find((item) => item.role === UserRole.ADMIN)?._count._all ?? 0,
      verifiedTeachers,
      autoApprovedTeachers,
    };

    const courses = {
      total: courseByStatus.reduce((sum, item) => sum + item._count._all, 0),
      published: courseByStatus.find((item) => item.status === CourseStatus.PUBLISHED)?._count._all ?? 0,
      pendingReview:
        courseByStatus.find((item) => item.status === CourseStatus.PENDING_REVIEW)?._count._all ?? 0,
      draft: courseByStatus.find((item) => item.status === CourseStatus.DRAFT)?._count._all ?? 0,
      archived: courseByStatus.find((item) => item.status === CourseStatus.ARCHIVED)?._count._all ?? 0,
    };

    const enrollments = {
      total: enrollmentByStatus.reduce((sum, item) => sum + item._count._all, 0),
      active: enrollmentByStatus.find((item) => item.status === EnrollmentStatus.ACTIVE)?._count._all ?? 0,
      completed:
        enrollmentByStatus.find((item) => item.status === EnrollmentStatus.COMPLETED)?._count._all ?? 0,
      cancelled:
        enrollmentByStatus.find((item) => item.status === EnrollmentStatus.CANCELLED)?._count._all ?? 0,
    };

    const courseRevenue = revenueByType.find((item) => item.paymentType === PaymentType.COURSE_PURCHASE);
    const certRevenue = revenueByType.find((item) => item.paymentType === PaymentType.CERTIFICATE_NFT);

    const courseGross = Number(courseRevenue?._sum.grossAmount?.toString() ?? '0');
    const certGross = Number(certRevenue?._sum.grossAmount?.toString() ?? '0');
    const coursePlatform = Number(courseRevenue?._sum.platformFeeAmount?.toString() ?? '0');
    const certPlatform = Number(certRevenue?._sum.platformFeeAmount?.toString() ?? '0');
    const courseNet = Number(courseRevenue?._sum.instructorRevenueAmount?.toString() ?? '0');
    const certNet = Number(certRevenue?._sum.instructorRevenueAmount?.toString() ?? '0');

    return {
      users,
      courses,
      enrollments,
      certificates: {
        total: totalCertificates,
        issued: issuedCertificates,
      },
      payments: {
        total: totalPayments,
        paid: paidPayments,
      },
      revenue: {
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
            paidOrders: certRevenue?._count._all ?? 0,
            gross: String(certGross),
            platformFee: String(certPlatform),
            instructorNet: String(certNet),
          },
        },
      },
    };
  }

  async listCourses(status?: CourseStatus) {
    const items = await this.prisma.course.findMany({
      where: status ? { status } : {},
      include: {
        teacher: {
          select: {
            id: true,
            fullName: true,
            email: true,
            isInstructorVerified: true,
            autoApproveCourses: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return items.sort((a, b) => {
      if (a.status === CourseStatus.PENDING_REVIEW && b.status !== CourseStatus.PENDING_REVIEW) return -1;
      if (b.status === CourseStatus.PENDING_REVIEW && a.status !== CourseStatus.PENDING_REVIEW) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  async updateInstructorTrust(
    adminId: string,
    userId: string,
    input: {
      isInstructorVerified: boolean;
      autoApproveCourses: boolean;
      verificationNote?: string;
    },
  ) {
    const before = await this.usersService.getById(userId);
    const updated = await this.usersService.updateInstructorTrust(userId, adminId, input);

    if (before.isInstructorVerified !== updated.isInstructorVerified) {
      await this.notificationsService.create({
        userId: updated.id,
        type: updated.isInstructorVerified
          ? NotificationType.INSTRUCTOR_VERIFIED
          : NotificationType.INSTRUCTOR_UNVERIFIED,
        title: updated.isInstructorVerified
          ? 'Tài khoản giảng viên đã được xác thực'
          : 'Tài khoản giảng viên đã bị gỡ xác thực',
        body: updated.isInstructorVerified
          ? `Hồ sơ giảng viên của bạn đã được xác thực.${updated.autoApproveCourses ? ' Tính năng tự duyệt khóa học đã được bật.' : ''}`
          : 'Hồ sơ giảng viên của bạn đã bị gỡ xác thực. Các khóa học mới sẽ cần kiểm duyệt thủ công.',
        data: {
          isInstructorVerified: updated.isInstructorVerified,
          autoApproveCourses: updated.autoApproveCourses,
          verificationNote: updated.instructorVerificationNote,
        },
      });
    }

    return updated;
  }

  async listCertificatePricing(options?: { includeInactive?: boolean }) {
    const includeInactive = options?.includeInactive ?? true;
    const items = await this.prisma.certificatePricingTier.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return items.map((item) => ({
      id: item.id,
      tier: item.tier,
      label: item.label,
      price: Number(item.price.toString()),
      currency: item.currency,
      features: normaliseTierFeatures(item.features),
      sortOrder: item.sortOrder,
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  }

  async createCertificatePricingTier(dto: CreateCertificatePricingTierDto) {
    const exists = await this.prisma.certificatePricingTier.findUnique({
      where: { tier: dto.tier },
      select: { id: true },
    });
    if (exists) {
      throw new ConflictException('Gói giá cho loại chứng chỉ này đã tồn tại');
    }

    const created = await this.prisma.certificatePricingTier.create({
      data: {
        tier: dto.tier,
        label: dto.label.trim(),
        price: new Prisma.Decimal(dto.price),
        currency: (dto.currency ?? 'VND').toUpperCase(),
        features: dto.features.map((item) => item.trim()).filter(Boolean),
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });

    return {
      id: created.id,
      tier: created.tier,
      label: created.label,
      price: Number(created.price.toString()),
      currency: created.currency,
      features: normaliseTierFeatures(created.features),
      sortOrder: created.sortOrder,
      isActive: created.isActive,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    };
  }

  async updateCertificatePricingTier(id: string, dto: UpdateCertificatePricingTierDto) {
    const existing = await this.prisma.certificatePricingTier.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy gói giá chứng chỉ');
    }

    if (dto.tier && dto.tier !== existing.tier) {
      const tierConflict = await this.prisma.certificatePricingTier.findUnique({
        where: { tier: dto.tier },
        select: { id: true },
      });
      if (tierConflict) {
        throw new ConflictException('Gói giá cho loại chứng chỉ này đã tồn tại');
      }
    }

    const updated = await this.prisma.certificatePricingTier.update({
      where: { id },
      data: {
        tier: dto.tier,
        label: dto.label?.trim(),
        price: dto.price !== undefined ? new Prisma.Decimal(dto.price) : undefined,
        currency: dto.currency?.toUpperCase(),
        features: dto.features ? dto.features.map((item) => item.trim()).filter(Boolean) : undefined,
        sortOrder: dto.sortOrder,
        isActive: dto.isActive,
      },
    });

    return {
      id: updated.id,
      tier: updated.tier,
      label: updated.label,
      price: Number(updated.price.toString()),
      currency: updated.currency,
      features: normaliseTierFeatures(updated.features),
      sortOrder: updated.sortOrder,
      isActive: updated.isActive,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  async deleteCertificatePricingTier(id: string) {
    const existing = await this.prisma.certificatePricingTier.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy gói giá chứng chỉ');
    }

    const inUse = await this.prisma.payment.count({
      where: {
        paymentType: PaymentType.CERTIFICATE_NFT,
        certificateTier: existing.tier,
      },
    });
    if (inUse > 0) {
      throw new ConflictException(
        'Không thể xóa gói giá đã được tham chiếu trong bản ghi thanh toán',
      );
    }

    await this.prisma.certificatePricingTier.delete({
      where: { id },
    });
  }

  async moderateCourse(adminId: string, courseId: string, status: CourseStatus, note?: string) {
    if (status === CourseStatus.PENDING_REVIEW) {
      throw new BadRequestException('Trạng thái chờ duyệt chỉ được tạo bởi giảng viên hoặc hệ thống');
    }

    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }

    const actionSource =
      status === CourseStatus.PUBLISHED
        ? CourseModerationActionSource.ADMIN_APPROVE
        : status === CourseStatus.DRAFT
          ? CourseModerationActionSource.ADMIN_REJECT
          : CourseModerationActionSource.ADMIN_ARCHIVE;
    const notificationType =
      status === CourseStatus.PUBLISHED
        ? NotificationType.COURSE_APPROVED
        : status === CourseStatus.DRAFT
          ? NotificationType.COURSE_REJECTED
          : NotificationType.COURSE_ARCHIVED;

    const [updated] = await this.prisma.$transaction([
      this.prisma.course.update({ where: { id: courseId }, data: { status } }),
      this.prisma.courseModerationLog.create({
        data: {
          courseId,
          actorUserId: adminId,
          fromStatus: course.status,
          toStatus: status,
          actionSource,
          note,
        },
      }),
    ]);

    if (status !== course.status) {
      await this.notificationsService.create({
        userId: course.teacherId,
        type: notificationType,
        title:
          status === CourseStatus.PUBLISHED
            ? 'Khóa học đã được duyệt'
            : status === CourseStatus.DRAFT
              ? 'Khóa học cần chỉnh sửa trước khi duyệt lại'
              : 'Khóa học đã bị gỡ khỏi sàn',
        body:
          status === CourseStatus.PUBLISHED
            ? `Khóa học "${course.title}" đã được duyệt và hiện hiển thị công khai trên sàn.`
            : status === CourseStatus.DRAFT
              ? `Khóa học "${course.title}" chưa đạt yêu cầu và đã được trả về bản nháp.${note ? ` Ghi chú: ${note}` : ''}`
              : `Khóa học "${course.title}" đã bị gỡ khỏi sàn.${note ? ` Ghi chú: ${note}` : ''}`,
        data: {
          courseId: course.id,
          courseTitle: course.title,
          fromStatus: course.status,
          toStatus: status,
          note: note ?? null,
        },
      });
    }

    return updated;
  }

  listModerationLogs(courseId?: string) {
    return this.prisma.courseModerationLog.findMany({
      where: courseId ? { courseId } : {},
      include: {
        course: { select: { id: true, title: true, slug: true, status: true } },
        actorUser: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}
