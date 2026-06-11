'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { certificatesApi } from '@/lib/api/certificates';
import { labelCertificateStatus, labelCertificateTier } from '@/lib/enum-labels';
import type { CertificateVerification } from '@/types/api';
import { shortHash } from '@/lib/utils';

export default function VerifyResultPage({
  params,
}: {
  params: { mode: string; value: string };
}) {
  const [result, setResult] = useState<CertificateVerification | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const v = decodeURIComponent(params.value);
        const response =
          params.mode === 'code' ? await certificatesApi.verifyByCode(v) : await certificatesApi.verifyByHash(v);
        setResult(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không xác minh được');
      }
    })();
  }, [params.mode, params.value]);

  return (
    <div className="section-shell py-12" data-testid="certificate-verify-page">
      <h1 className="font-[var(--font-display)] text-3xl font-bold text-slate-900">Kết quả xác minh</h1>
      {error && (
        <div className="card mt-6 border-rose-200 p-6 text-rose-600" data-testid="certificate-verify-error" role="alert">
          {error}
        </div>
      )}
      {!error && !result && <p className="mt-6 text-slate-500">Đang kiểm tra...</p>}
      {result && (
        <div className={`card mt-6 p-6 ${result.valid ? 'border-emerald-200' : 'border-rose-200'}`} data-testid="certificate-verify-result">
          <p className={`text-lg font-semibold ${result.valid ? 'text-emerald-700' : 'text-rose-700'}`}>
            {result.valid ? 'Chứng chỉ hợp lệ theo dữ liệu hệ thống' : 'Không tìm thấy chứng chỉ hợp lệ'}
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className={`rounded-xl border px-3 py-2 text-sm ${result.valid ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700' : 'border-rose-200 bg-rose-50/70 text-rose-700'}`}>
              <p className="font-semibold">Đối chiếu off-chain</p>
              <p>{result.valid ? 'Dữ liệu chứng chỉ khớp và hợp lệ.' : 'Không khớp dữ liệu chứng chỉ trên hệ thống.'}</p>
            </div>
            <div className={`rounded-xl border px-3 py-2 text-sm ${result.onChain?.exists ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700' : 'border-amber-200 bg-amber-50/70 text-amber-700'}`}>
              <p className="font-semibold">Đối chiếu on-chain</p>
              <p>{result.onChain?.exists ? 'Đã tìm thấy hash trên blockchain.' : 'Chưa đối chiếu được hash blockchain.'}</p>
            </div>
          </div>

          {result.certificate && (
            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Mã chứng chỉ</dt>
                <dd className="font-medium">{result.certificate.certificateCode}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Gói chứng chỉ</dt>
                <dd className="font-medium">{labelCertificateTier(result.certificate.tier)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Trạng thái</dt>
                <dd className="font-medium">{labelCertificateStatus(result.certificate.status)}</dd>
              </div>
              {result.certificate.tokenId && (
                <div>
                  <dt className="text-slate-500">Mã token</dt>
                  <dd className="font-medium">{result.certificate.tokenId}</dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Hash</dt>
                <dd className="break-all font-mono text-xs">{result.certificate.hash}</dd>
              </div>
              {result.certificate.txHash && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Mã giao dịch (Tx Hash)</dt>
                  <dd className="break-all font-mono text-xs">{shortHash(result.certificate.txHash, 12, 10)}</dd>
                </div>
              )}
              {result.certificate.walletAddress && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Ví nhận NFT</dt>
                  <dd className="break-all text-xs">{result.certificate.walletAddress}</dd>
                </div>
              )}
              {result.certificate.course && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Khóa học</dt>
                  <dd className="font-medium">{result.certificate.course.title}</dd>
                </div>
              )}
              {result.certificate.user && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Học viên</dt>
                  <dd className="font-medium">{result.certificate.user.fullName}</dd>
                </div>
              )}
            </dl>
          )}

          {result.onChain && (
            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
              <p className="font-medium text-slate-700">Đối chiếu blockchain (on-chain)</p>
              <p>Khớp hash trên blockchain: {result.onChain.exists ? 'Có' : 'Không'}</p>
              {result.onChain.issuer && <p className="break-all">Địa chỉ cấp: {result.onChain.issuer}</p>}
              {result.onChain.tokenId && <p>Mã token: {result.onChain.tokenId}</p>}
              {result.onChain.recipient && <p className="break-all">Người nhận: {result.onChain.recipient}</p>}
              {result.onChain.contractAddress && <p className="break-all">Hợp đồng: {result.onChain.contractAddress}</p>}
              {result.onChain.timestamp && <p>Thời điểm cấp: {new Date(result.onChain.timestamp * 1000).toLocaleString('vi-VN')}</p>}
            </div>
          )}

          {result.employerProof && (
            <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50/50 p-3 text-sm">
              <p className="font-semibold text-brand-700">Bằng chứng nhà tuyển dụng</p>
              <p className="mt-1 text-xs text-slate-600">Chữ ký: {result.employerProof.signature ?? 'Không có'}</p>
              <pre className="mt-2 overflow-auto rounded-lg bg-white p-2 text-[11px] leading-relaxed text-slate-700">
                {JSON.stringify(result.employerProof.payload, null, 2)}
              </pre>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/certificates/verify" className="btn-secondary">
              Xác minh chứng chỉ khác
            </Link>
            <Link href="/courses" className="btn-ghost">
              Quay lại sàn khóa học
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
