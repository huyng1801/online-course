import { CertificateTier } from '@prisma/client';

export interface CertificateTierPricing {
  id?: string;
  tier: CertificateTier;
  label: string;
  price: number;
  currency: string;
  features: string[];
  sortOrder: number;
  isActive: boolean;
}

export const DEFAULT_CERTIFICATE_TIER_PRICING: CertificateTierPricing[] = [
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
];

export function normaliseTierFeatures(features: unknown): string[] {
  if (!Array.isArray(features)) return [];
  return features
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

export function isValidEvmAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}
