'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { EmptyState } from '@/components/empty-state';
import { certificatesApi } from '@/lib/api/certificates';
import { labelCertificateStatus, labelCertificateTier } from '@/lib/enum-labels';
import type { Certificate } from '@/types/api';
import { shortHash } from '@/lib/utils';

export default function MyCertificatesPage() {
  return (
    <AuthGuard>
      <MyCertificatesContent />
    </AuthGuard>
  );
}

function MyCertificatesContent() {
  const [items, setItems] = useState<Certificate[]>([]);

  useEffect(() => {
    certificatesApi.myCertificates().then(setItems).catch(() => setItems([]));
  }, []);

  return (
    <div className="section-shell py-10" data-testid="my-certificates-page">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-[var(--font-display)] text-3xl font-bold text-slate-900">Chứng chỉ NFT của tôi</h1>
          <p className="text-sm text-slate-500">Chứng chỉ NFT không thể chuyển nhượng, có xác minh công khai và bằng chứng chống giả mạo.</p>
        </div>
        <Link href="/certificates/verify" className="btn-secondary">
          Cổng xác minh
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.length === 0 ? (
          <EmptyState
            title="Bạn chưa có chứng chỉ"
            hint="Hoàn thành khóa học và mua gói NFT phù hợp để hệ thống cấp chứng chỉ."
            actionHref="/my-courses"
            actionLabel="Đi tới khóa học của tôi"
          />
        ) : (
          items.map((certificate) => (
            <div key={certificate.id} className="card p-5" data-testid={`certificate-card-${certificate.id}`}>
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono text-xs text-slate-500">{certificate.certificateCode}</p>
                <span className={certificate.status === 'ISSUED' ? 'badge-green' : 'badge-yellow'}>
                  {labelCertificateStatus(certificate.status)}
                </span>
              </div>

              <h3 className="mt-2 text-base font-semibold">{certificate.course?.title ?? 'Khóa học'}</h3>
              <p className="mt-1 text-xs text-slate-500">
                Gói: {labelCertificateTier(certificate.tier)}
              </p>

              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <p className="break-all font-mono">Hash: {shortHash(certificate.hash, 14, 10)}</p>
                {certificate.txHash && <p className="break-all font-mono">Tx: {shortHash(certificate.txHash, 12, 8)}</p>}
                {certificate.tokenId && <p>Mã token: {certificate.tokenId}</p>}
                {certificate.walletAddress && <p className="break-all">Ví nhận: {shortHash(certificate.walletAddress, 10, 8)}</p>}
              </div>

              <Link
                href={`/certificates/verify/hash/${encodeURIComponent(certificate.hash)}`}
                className="btn-secondary mt-4 w-full"
                data-testid={`verify-certificate-${certificate.id}`}
              >
                Xem trang xác minh
              </Link>
              <button
                className="btn-primary mt-2 w-full"
                data-testid={`download-certificate-${certificate.id}`}
                onClick={() =>
                  certificatesApi
                    .downloadPdf(certificate)
                    .catch((err) => toast.error(err instanceof Error ? err.message : 'Không tải được PDF'))
                }
              >
                Tải PDF + QR
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
