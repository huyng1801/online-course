import { api } from './client';
import type {
  Certificate,
  CertificateTier,
  CertificateTierPricing,
  CertificateVerification,
  Payment,
} from '@/types/api';

export const certificatesApi = {
  pricing() {
    return api.get<CertificateTierPricing[]>('/certificates/pricing');
  },
  createOrder(body: { courseId: string; tier: CertificateTier; walletAddress: string }) {
    return api.post<Payment>('/certificates/orders', body);
  },
  issue(courseId: string) {
    return api.post<Certificate>('/certificates/issue', { courseId });
  },
  myCertificates() {
    return api.get<Certificate[]>('/certificates/me');
  },
  verifyByHash(hash: string) {
    return api.get<CertificateVerification>(`/certificates/verify/hash/${hash}`);
  },
  verifyByCode(code: string) {
    return api.get<CertificateVerification>(`/certificates/verify/code/${code}`);
  },
  async downloadPdf(certificate: Certificate) {
    const response = await api.raw.get(`/certificates/${certificate.id}/pdf`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(response.data);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${certificate.certificateCode}.pdf`;
    anchor.click();
    URL.revokeObjectURL(url);
  },
};
