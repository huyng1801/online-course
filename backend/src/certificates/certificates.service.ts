import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Certificate,
  CertificateStatus,
  CertificateTier,
  PaymentStatus,
  PaymentType,
  UserRole,
} from '@prisma/client';
import { createHmac, randomBytes } from 'crypto';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

import { BlockchainService } from '../blockchain/blockchain.service';
import { sha256Hex } from '../common/utils/hash.util';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

import {
  DEFAULT_CERTIFICATE_TIER_PRICING,
  normaliseTierFeatures,
  type CertificateTierPricing,
} from './certificate-pricing';

const CERTIFICATE_TIER_LABELS: Record<CertificateTier, string> = {
  [CertificateTier.STANDARD]: 'Tiêu chuẩn',
  [CertificateTier.PRO]: 'Chuyên nghiệp',
  [CertificateTier.EMPLOYER_VERIFY]: 'Xác minh nhà tuyển dụng',
};

@Injectable()
export class CertificatesService {
  private readonly logger = new Logger(CertificatesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly enrollmentsService: EnrollmentsService,
    private readonly blockchainService: BlockchainService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getPricingCatalog(options?: { includeInactive?: boolean }) {
    const includeInactive = options?.includeInactive ?? false;
    const rows = await this.prisma.certificatePricingTier.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    if (rows.length === 0) {
      return DEFAULT_CERTIFICATE_TIER_PRICING;
    }

    return rows.map((row) => ({
      id: row.id,
      tier: row.tier,
      label: row.label,
      price: Number(row.price.toString()),
      currency: row.currency,
      features: normaliseTierFeatures(row.features),
      sortOrder: row.sortOrder,
      isActive: row.isActive,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  async getTierPricingByTier(tier: CertificateTier): Promise<CertificateTierPricing> {
    const row = await this.prisma.certificatePricingTier.findUnique({
      where: { tier },
    });

    if (!row) {
      const fallback = DEFAULT_CERTIFICATE_TIER_PRICING.find((item) => item.tier === tier);
      if (!fallback) {
        throw new NotFoundException('Không tìm thấy gói giá chứng chỉ');
      }
      return fallback;
    }

    if (!row.isActive) {
      throw new ConflictException('Gói chứng chỉ đã chọn hiện không khả dụng');
    }

    return {
      id: row.id,
      tier: row.tier,
      label: row.label,
      price: Number(row.price.toString()),
      currency: row.currency,
      features: normaliseTierFeatures(row.features),
      sortOrder: row.sortOrder,
      isActive: row.isActive,
    };
  }

  /**
   * Backward-compatible endpoint for direct issuing.
   * V1 marketplace should use payment flow via /certificates/orders.
   */
  async issue(userId: string, courseId: string): Promise<Certificate> {
    return this.issueCertificateInternal({
      userId,
      courseId,
      tier: CertificateTier.STANDARD,
      walletAddress: process.env.CERTIFICATE_FALLBACK_WALLET || undefined,
      paymentId: null,
      allowExistingIssued: false,
      codePrefix: 'CERT',
    });
  }

  async issueFromCertificatePayment(paymentId: string): Promise<Certificate> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        course: { select: { id: true, title: true, slug: true } },
      },
    });

    if (!payment) {
      throw new NotFoundException('Không tìm thấy giao dịch');
    }
    if (payment.paymentType !== PaymentType.CERTIFICATE_NFT) {
      throw new ConflictException('Giao dịch này không phải đơn chứng chỉ NFT');
    }
    if (payment.status !== PaymentStatus.PAID) {
      throw new ConflictException('Giao dịch chứng chỉ chưa hoàn tất');
    }
    if (!payment.certificateTier) {
      throw new ConflictException('Thiếu gói chứng chỉ trong giao dịch');
    }
    if (!payment.walletAddress) {
      throw new ConflictException('Thiếu địa chỉ ví trong giao dịch chứng chỉ');
    }

    const certificate = await this.issueCertificateInternal({
      userId: payment.userId,
      courseId: payment.courseId,
      tier: payment.certificateTier,
      walletAddress: payment.walletAddress,
      paymentId: payment.id,
      allowExistingIssued: true,
      codePrefix: 'CERT-NFT',
    });

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        nftTokenId: certificate.tokenId ?? payment.nftTokenId,
        nftContractAddress: certificate.nftContractAddress ?? payment.nftContractAddress,
      },
    });

    return certificate;
  }

  async listMyCertificates(userId: string) {
    return this.prisma.certificate.findMany({
      where: { userId },
      include: {
        course: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { issuedAt: 'desc' },
    });
  }

  async verifyByHash(hash: string) {
    const normalised = hash.startsWith('0x') ? hash.slice(2) : hash;
    const certificate = await this.prisma.certificate.findUnique({
      where: { hash: normalised },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        course: { select: { id: true, title: true, slug: true } },
      },
    });
    if (!certificate) {
      throw new NotFoundException('Không tìm thấy chứng chỉ');
    }

    const onChain = await this.blockchainService.verifyCertificate(`0x${normalised}`);
    return {
      valid: certificate.status === CertificateStatus.ISSUED && (!onChain.onChain || onChain.exists),
      certificate,
      onChain,
      employerProof:
        certificate.tier === CertificateTier.EMPLOYER_VERIFY && certificate.employerProofPayload
          ? {
              payload: certificate.employerProofPayload,
              signature: certificate.employerProofSignature,
              algorithm: 'HMAC-SHA256',
            }
          : null,
    };
  }

  async verifyByCode(code: string) {
    const certificate = await this.prisma.certificate.findUnique({
      where: { certificateCode: code },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        course: { select: { id: true, title: true, slug: true } },
      },
    });
    if (!certificate) {
      throw new NotFoundException('Không tìm thấy chứng chỉ');
    }
    const onChain = await this.blockchainService.verifyCertificate(`0x${certificate.hash}`);
    return {
      valid: certificate.status === CertificateStatus.ISSUED && (!onChain.onChain || onChain.exists),
      certificate,
      onChain,
      employerProof:
        certificate.tier === CertificateTier.EMPLOYER_VERIFY && certificate.employerProofPayload
          ? {
              payload: certificate.employerProofPayload,
              signature: certificate.employerProofSignature,
              algorithm: 'HMAC-SHA256',
            }
          : null,
    };
  }

  async generatePdf(certificateId: string, viewer: { id: string; role: UserRole }) {
    const certificate = await this.prisma.certificate.findUnique({
      where: { id: certificateId },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        course: { select: { id: true, title: true, slug: true } },
      },
    });
    if (!certificate) {
      throw new NotFoundException('Không tìm thấy chứng chỉ');
    }
    if (viewer.role !== UserRole.ADMIN && certificate.userId !== viewer.id) {
      throw new ForbiddenException('Bạn không có quyền truy cập chứng chỉ này');
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const verifyUrl = `${frontendUrl.replace(/\/$/, '')}/certificates/verify/hash/${certificate.hash}`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 220 });
    const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 48 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc
        .fontSize(12)
        .fillColor('#2563eb')
        .text('Sàn khóa học trực tuyến — Chứng chỉ NFT Blockchain', { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(30).fillColor('#0f172a').text('Chứng Nhận Hoàn Thành', { align: 'center' });
      doc.moveDown(1.5);
      doc.fontSize(13).fillColor('#64748b').text('Chứng chỉ này được cấp cho', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(24).fillColor('#111827').text(certificate.user.fullName, { align: 'center' });
      doc.moveDown(0.8);
      doc.fontSize(13).fillColor('#64748b').text('vì đã hoàn thành xuất sắc khóa học', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(20).fillColor('#111827').text(certificate.course.title, { align: 'center' });
      doc.moveDown(1.5);

      doc.fontSize(10).fillColor('#334155');
      const certificateTierLabel =
        (certificate.tier && CERTIFICATE_TIER_LABELS[certificate.tier]) ??
        CERTIFICATE_TIER_LABELS[CertificateTier.STANDARD];
      doc.text(`Mã chứng chỉ: ${certificate.certificateCode}`);
      doc.text(`Gói chứng chỉ: ${certificateTierLabel}`);
      doc.text(`Thời điểm cấp: ${certificate.issuedAt?.toISOString() ?? 'Đang chờ'}`);
      doc.text(`Hash blockchain: ${certificate.hash}`);
      doc.text(`Mã giao dịch: ${certificate.txHash ?? 'Đang chờ'}`);
      doc.text(`Mã token: ${certificate.tokenId ?? 'Đang chờ'}`);
      doc.text(`Ví nhận: ${certificate.walletAddress ?? 'Không có'}`);
      doc.text(`URL xác minh: ${verifyUrl}`);

      doc.image(qrBuffer, 235, 600, { width: 125, height: 125 });
      doc.fontSize(9).fillColor('#64748b').text('Quét mã QR để xác minh tính xác thực của chứng chỉ', 0, 742, {
        align: 'center',
      });
      doc.end();
    });

    return {
      buffer,
      filename: `${certificate.certificateCode}.pdf`,
    };
  }

  private async issueCertificateInternal(args: {
    userId: string;
    courseId: string;
    tier: CertificateTier;
    walletAddress?: string;
    paymentId: string | null;
    allowExistingIssued: boolean;
    codePrefix: string;
  }): Promise<Certificate> {
    await this.enrollmentsService.ensureCompleted(args.userId, args.courseId);

    const existing = await this.prisma.certificate.findUnique({
      where: { userId_courseId: { userId: args.userId, courseId: args.courseId } },
    });

    if (existing?.status === CertificateStatus.ISSUED) {
      if (args.allowExistingIssued) {
        return existing;
      }
      throw new ConflictException('Chứng chỉ cho khóa học này đã được cấp');
    }

    const course = await this.prisma.course.findUnique({
      where: { id: args.courseId },
      select: { id: true, title: true, slug: true },
    });
    const user = await this.prisma.user.findUnique({
      where: { id: args.userId },
      select: { id: true, fullName: true, email: true },
    });
    if (!course || !user) {
      throw new NotFoundException('Dữ liệu cấp chứng chỉ không hợp lệ');
    }

    const issuedAt = new Date();
    const certificateCode = this.generateCode(args.codePrefix);
    const hash = sha256Hex(
      JSON.stringify({
        userId: args.userId,
        courseId: args.courseId,
        certificateCode,
        tier: args.tier,
        walletAddress: args.walletAddress ?? null,
        issuedAt: issuedAt.toISOString(),
      }),
    );

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const metadataUri = `${frontendUrl.replace(/\/$/, '')}/certificates/verify/hash/${hash}`;

    const mintResult = await this.blockchainService.mintCertificate({
      hashHex: `0x${hash}`,
      recipient: args.walletAddress,
      tokenUri: metadataUri,
    });

    const employerProof =
      args.tier === CertificateTier.EMPLOYER_VERIFY
        ? this.buildEmployerProof({
            certificateCode,
            hash,
            tier: args.tier,
            issuedAt,
            learnerName: user.fullName,
            learnerEmail: user.email,
            courseTitle: course.title,
            walletAddress: args.walletAddress ?? null,
            tokenId: mintResult.tokenId ?? null,
          })
        : null;

    const data = {
      userId: args.userId,
      courseId: args.courseId,
      paymentId: args.paymentId,
      certificateCode,
      hash,
      txHash: mintResult.txHash,
      status: CertificateStatus.ISSUED,
      tier: args.tier,
      walletAddress: args.walletAddress,
      tokenId: mintResult.tokenId,
      metadataUri,
      nftContractAddress: mintResult.contractAddress,
      employerProofPayload: employerProof?.payload,
      employerProofSignature: employerProof?.signature,
      issuedAt,
    };

    const certificate = existing
      ? await this.prisma.certificate.update({ where: { id: existing.id }, data })
      : await this.prisma.certificate.create({ data });

    await this.notifyCertificateIssued(certificate);
    return certificate;
  }

  private generateCode(prefix: string): string {
    return `${prefix}-${Date.now()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  private buildEmployerProof(input: {
    certificateCode: string;
    hash: string;
    tier: CertificateTier;
    issuedAt: Date;
    learnerName: string;
    learnerEmail: string;
    courseTitle: string;
    walletAddress: string | null;
    tokenId: string | null;
  }) {
    const payload = {
      certificateCode: input.certificateCode,
      hash: input.hash,
      tier: input.tier,
      issuedAt: input.issuedAt.toISOString(),
      learnerName: input.learnerName,
      learnerEmail: input.learnerEmail,
      courseTitle: input.courseTitle,
      walletAddress: input.walletAddress,
      tokenId: input.tokenId,
      issuer: 'online-course-marketplace',
    };

    const secret = process.env.EMPLOYER_PROOF_SECRET || process.env.JWT_ACCESS_SECRET || 'dev-proof-secret';
    const signature = createHmac('sha256', secret)
      .update(JSON.stringify(payload), 'utf8')
      .digest('hex');

    return { payload, signature };
  }

  private async notifyCertificateIssued(certificate: Certificate) {
    const course = await this.prisma.course.findUnique({
      where: { id: certificate.courseId },
      select: { id: true, title: true, slug: true },
    });
    await this.notificationsService.create({
      userId: certificate.userId,
      type: 'CERTIFICATE_ISSUED',
      title: 'Đã cấp chứng chỉ NFT',
      body: course
        ? `Chứng chỉ NFT cho "${course.title}" đã sẵn sàng và có thể xác minh công khai.`
        : 'Chứng chỉ NFT của bạn đã sẵn sàng và có thể xác minh công khai.',
      data: {
        certificateId: certificate.id,
        certificateCode: certificate.certificateCode,
        hash: certificate.hash,
        txHash: certificate.txHash ?? null,
        tokenId: certificate.tokenId ?? null,
        tier: certificate.tier ?? null,
        walletAddress: certificate.walletAddress ?? null,
        courseId: certificate.courseId,
        courseSlug: course?.slug ?? null,
        courseTitle: course?.title ?? null,
      },
    });
  }
}

