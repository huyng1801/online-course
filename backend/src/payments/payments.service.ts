import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  forwardRef,
} from '@nestjs/common';
import { Payment, PaymentStatus, PaymentType, Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';

import { CreateCertificateOrderDto } from '../certificates/dto/create-certificate-order.dto';
import { CertificatesService } from '../certificates/certificates.service';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

import { CreatePaymentDto } from './dto/create-payment.dto';
import { calculateRevenueSplit } from './payment-utils';
import {
  ZaloPayCheckoutMethod,
  mapCheckoutMethodToBankCode,
  mapCheckoutMethodToPreferredPaymentMethods,
} from './zalopay/zalopay-checkout-method';
import { ZaloPayService } from './zalopay/zalopay.service';

/**
 * Mock payment provider. Real integrations (Stripe, ZaloPay, MoMo, etc.)
 * should replace `simulatePay` with actual webhook + verification logic.
 */
@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly enrollmentsService: EnrollmentsService,
    private readonly zaloPayService: ZaloPayService,
    private readonly notificationsService: NotificationsService,
    @Inject(forwardRef(() => CertificatesService))
    private readonly certificatesService: CertificatesService,
  ) {}

  async createOrder(userId: string, dto: CreatePaymentDto): Promise<Payment> {
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }

    const price = course.price.toNumber();
    if (price <= 0) {
      throw new BadRequestException('Khóa học này miễn phí, không cần thanh toán');
    }

    const existingPaid = await this.prisma.payment.findFirst({
      where: {
        userId,
        courseId: course.id,
        status: PaymentStatus.PAID,
        paymentType: PaymentType.COURSE_PURCHASE,
      },
    });
    if (existingPaid) {
      throw new ConflictException('Khóa học này đã được thanh toán');
    }

    const split = calculateRevenueSplit(course.price);

    return this.prisma.payment.create({
      data: {
        userId,
        courseId: course.id,
        amount: course.price,
        grossAmount: split.grossAmount,
        platformFeeAmount: split.platformFeeAmount,
        instructorRevenueAmount: split.instructorRevenueAmount,
        currency: 'VND',
        reference: this.generateReference('COURSE'),
        status: PaymentStatus.PENDING,
        paymentType: PaymentType.COURSE_PURCHASE,
      },
    });
  }

  async createCertificateOrder(userId: string, dto: CreateCertificateOrderDto): Promise<Payment> {
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course) {
      throw new NotFoundException('Không tìm thấy khóa học');
    }

    await this.enrollmentsService.ensureCompleted(userId, dto.courseId);

    const existingCertificate = await this.prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId: dto.courseId } },
    });
    if (existingCertificate?.status === 'ISSUED') {
      throw new ConflictException('Chứng chỉ cho khóa học này đã được cấp');
    }

    const existingOrder = await this.prisma.payment.findFirst({
      where: {
        userId,
        courseId: dto.courseId,
        paymentType: PaymentType.CERTIFICATE_NFT,
        status: { in: [PaymentStatus.PENDING, PaymentStatus.PAID] },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (existingOrder) {
      throw new ConflictException('Đã tồn tại đơn thanh toán chứng chỉ cho khóa học này');
    }

    const tier = await this.certificatesService.getTierPricingByTier(dto.tier);
    const split = calculateRevenueSplit(tier.price);

    return this.prisma.payment.create({
      data: {
        userId,
        courseId: dto.courseId,
        amount: split.grossAmount,
        grossAmount: split.grossAmount,
        platformFeeAmount: split.platformFeeAmount,
        instructorRevenueAmount: split.instructorRevenueAmount,
        currency: tier.currency,
        status: PaymentStatus.PENDING,
        paymentType: PaymentType.CERTIFICATE_NFT,
        certificateTier: dto.tier,
        walletAddress: dto.walletAddress,
        reference: this.generateReference('CERT'),
      },
    });
  }

  async createZaloPayPaymentUrl(
    userId: string,
    paymentId: string,
    ipAddress: string,
    method: ZaloPayCheckoutMethod = ZaloPayCheckoutMethod.AUTO,
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { course: { select: { title: true } } },
    });
    if (!payment) {
      throw new NotFoundException('Không tìm thấy giao dịch');
    }
    if (payment.userId !== userId) {
      throw new BadRequestException('Giao dịch không thuộc về người dùng hiện tại');
    }
    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException(`Giao dịch đã ở trạng thái ${payment.status}`);
    }

    this.zaloPayService.assertConfigured();

    const orderInfo =
      payment.paymentType === PaymentType.CERTIFICATE_NFT
        ? `Thanh toán chứng chỉ NFT ${payment.certificateTier ?? ''} ${payment.course.title}`.trim()
        : `Thanh toán khóa học ${payment.course.title}`;
    const preferredPaymentMethods = mapCheckoutMethodToPreferredPaymentMethods(method);
    const bankCode = mapCheckoutMethodToBankCode(method);

    const result = await this.zaloPayService.createOrder({
      paymentReference: payment.reference,
      amount: Number(payment.amount),
      description: orderInfo,
      ipAddress: ipAddress || '127.0.0.1',
      userId: payment.userId,
      courseId: payment.courseId,
      bankCode,
      preferredPaymentMethods,
    });

    return {
      paymentUrl: result.orderUrl,
      appTransId: result.appTransId,
      provider: result.provider,
      orderToken: result.orderToken,
      qrCodeUrl: result.qrCodeUrl,
      checkoutMethod: method,
      preferredPaymentMethods,
      bankCode: bankCode || undefined,
    };
  }

  async handleZaloPayReturn(query: Record<string, unknown>) {
    this.zaloPayService.assertConfigured();

    const params = this.normaliseQuery(query);
    const verify = this.zaloPayService.verifyReturnPayload(params);
    const validSignature = verify.validSignature;
    const payment = await this.prisma.payment.findUnique({
      where: { reference: verify.paymentReference },
    });
    if (!payment) {
      throw new NotFoundException('Không tìm thấy giao dịch');
    }

    const wasPaid = payment.status === PaymentStatus.PAID;
    const shouldMarkPaid = verify.validSignature && verify.paid;
    const shouldMarkFailed = verify.validSignature && !verify.paid;

    const updated =
      payment.status === PaymentStatus.PAID
        ? payment
        : shouldMarkPaid || shouldMarkFailed
          ? await this.prisma.payment.update({
              where: { id: payment.id },
              data: {
                status: shouldMarkPaid ? PaymentStatus.PAID : PaymentStatus.FAILED,
                paidAt: shouldMarkPaid ? new Date() : null,
              },
            })
          : payment;

    const paid = updated.status === PaymentStatus.PAID;
    const becamePaid = !wasPaid && paid;

    if (becamePaid) {
      await this.processPaidPayment(updated);
      await this.notifyPaymentSucceeded(updated);
    }

    return {
      payment: updated,
      paid,
      validSignature,
      zalopay: verify.providerData,
      zalopayMessage: verify.providerMessage,
    };
  }

  async handleZaloPayCallback(body: Record<string, unknown>) {
    this.zaloPayService.assertConfigured();

    const verify = this.zaloPayService.verifyCallbackPayload(body);

    if (!verify.validSignature) {
      return { return_code: -1, return_message: 'invalid mac' };
    }

    if (!verify.paymentReference) {
      return { return_code: -1, return_message: 'invalid app_trans_id' };
    }

    const payment = await this.prisma.payment.findUnique({
      where: { reference: verify.paymentReference },
    });

    if (!payment) {
      return { return_code: 2, return_message: 'order not found' };
    }

    if (payment.status === PaymentStatus.PAID) {
      return { return_code: 1, return_message: 'success' };
    }

    const shouldMarkPaid = verify.paid;
    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: shouldMarkPaid ? PaymentStatus.PAID : PaymentStatus.FAILED,
        paidAt: shouldMarkPaid ? new Date() : null,
      },
    });

    if (shouldMarkPaid) {
      await this.processPaidPayment(updated);
      await this.notifyPaymentSucceeded(updated);
    }

    return { return_code: 1, return_message: 'success' };
  }

  /**
   * Marks a pending payment as PAID and runs the same post-payment dispatcher.
   * Replace this with provider webhooks in production.
   */
  async simulatePay(userId: string, paymentId: string): Promise<Payment> {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundException('Không tìm thấy giao dịch');
    }
    if (payment.userId !== userId) {
      throw new BadRequestException('Giao dịch không thuộc về người dùng hiện tại');
    }
    if (payment.status !== PaymentStatus.PENDING) {
      throw new BadRequestException(`Giao dịch đã ở trạng thái ${payment.status}`);
    }

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.PAID, paidAt: new Date() },
    });

    await this.processPaidPayment(updated);
    await this.notifyPaymentSucceeded(updated);

    return updated;
  }

  listMyPayments(userId: string) {
    const where: Prisma.PaymentWhereInput = { userId };
    return this.prisma.payment.findMany({
      where,
      include: { course: { select: { id: true, title: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async processPaidPayment(payment: Payment) {
    if (payment.paymentType === PaymentType.COURSE_PURCHASE) {
      try {
        await this.enrollmentsService.enroll(payment.userId, payment.courseId);
      } catch (err) {
        if (!(err instanceof ConflictException)) {
          throw err;
        }
      }
      return;
    }

    await this.certificatesService.issueFromCertificatePayment(payment.id);
  }

  private normaliseQuery(query: Record<string, unknown>): Record<string, string> {
    return Object.fromEntries(
      Object.entries(query)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => [key, Array.isArray(value) ? String(value[0]) : String(value)]),
    );
  }

  private generateReference(prefix: 'COURSE' | 'CERT'): string {
    return `PMT-${prefix}-${Date.now()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  private async notifyPaymentSucceeded(payment: Payment) {
    const course = await this.prisma.course.findUnique({
      where: { id: payment.courseId },
      select: { id: true, title: true, slug: true },
    });
    const isCertificatePayment = payment.paymentType === PaymentType.CERTIFICATE_NFT;

    await this.notificationsService.create({
      userId: payment.userId,
      type: 'PAYMENT_SUCCEEDED',
      title: isCertificatePayment ? 'Thanh toán chứng chỉ thành công' : 'Thanh toán thành công',
      body: isCertificatePayment
        ? course
          ? `Thanh toán chứng chỉ NFT cho "${course.title}" đã được xác nhận. Hệ thống đang mint NFT.`
          : 'Thanh toán chứng chỉ NFT đã được xác nhận. Hệ thống đang mint NFT.'
        : course
          ? `Thanh toán cho "${course.title}" đã được xác nhận. Bạn đã được ghi danh.`
          : 'Thanh toán đã được xác nhận và bạn đã được ghi danh.',
      data: {
        paymentId: payment.id,
        paymentType: payment.paymentType,
        reference: payment.reference,
        amount: payment.amount.toString(),
        grossAmount: payment.grossAmount.toString(),
        platformFeeAmount: payment.platformFeeAmount.toString(),
        instructorRevenueAmount: payment.instructorRevenueAmount.toString(),
        currency: payment.currency,
        courseId: payment.courseId,
        courseSlug: course?.slug ?? null,
        courseTitle: course?.title ?? null,
        certificateTier: payment.certificateTier ?? null,
        walletAddress: payment.walletAddress ?? null,
      },
    });
  }
}

