import { CertificateStatus, CertificateTier } from '@prisma/client';

import { BlockchainService } from '../blockchain/blockchain.service';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

import { CertificatesService } from './certificates.service';

describe('CertificatesService', () => {
  it('marks certificate verification valid only when the issued hash exists on-chain', async () => {
    const certificate = {
      id: 'cert_1',
      userId: 'user_1',
      courseId: 'course_1',
      certificateCode: 'CERT-1',
      hash: 'a'.repeat(64),
      txHash: '0xabc',
      status: CertificateStatus.ISSUED,
      tier: CertificateTier.EMPLOYER_VERIFY,
      employerProofPayload: { employer: 'demo' },
      employerProofSignature: 'proof-signature',
      issuedAt: new Date('2026-01-01T00:00:00.000Z'),
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      user: { id: 'user_1', fullName: 'Nguyen Van A', email: 'learner@example.com' },
      course: { id: 'course_1', title: 'Blockchain Course', slug: 'blockchain-course' },
    };
    const prisma = {
      certificate: {
        findUnique: jest.fn().mockResolvedValue(certificate),
      },
    };
    const blockchainService = {
      verifyCertificate: jest.fn().mockResolvedValue({
        exists: true,
        issuer: '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266',
        timestamp: 1770000000,
        onChain: true,
      }),
    };
    const service = new CertificatesService(
      prisma as unknown as PrismaService,
      {} as EnrollmentsService,
      blockchainService as unknown as BlockchainService,
      { create: jest.fn() } as unknown as NotificationsService,
    );

    const result = await service.verifyByHash(`0x${certificate.hash}`);

    expect(blockchainService.verifyCertificate).toHaveBeenCalledWith(`0x${certificate.hash}`);
    expect(result.valid).toBe(true);
    expect(result.certificate).toBe(certificate);
    expect(result.onChain.exists).toBe(true);
    expect(result.employerProof).toMatchObject({
      payload: { employer: 'demo' },
      signature: 'proof-signature',
    });
  });
});
