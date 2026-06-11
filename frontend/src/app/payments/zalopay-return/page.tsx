'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { labelCertificateTier, labelPaymentStatus, labelPaymentType } from '@/lib/enum-labels';
import { paymentsApi } from '@/lib/api/payments';
import type { ZaloPayReturnResult } from '@/types/api';
import { formatPrice } from '@/lib/utils';

function searchParamsToRecord(searchParams: URLSearchParams): Record<string, string> {
  const record: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    record[key] = value;
  });
  return record;
}

function ZaloPayReturnContent() {
  const searchParams = useSearchParams();
  const params = useMemo(() => searchParamsToRecord(searchParams), [searchParams]);
  const hasCallbackParams = Boolean(params.apptransid || params.app_trans_id || params.status);

  const [result, setResult] = useState<ZaloPayReturnResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hasCallbackParams) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setResult(null);

    paymentsApi
      .zaloPayReturn(params)
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không xác thực được giao dịch ZaloPay');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [params, hasCallbackParams]);

  return (
    <>
      {!hasCallbackParams && (
        <div className="card mt-6 border-slate-200 bg-slate-50/80 p-6 text-slate-700">
          <p className="font-semibold text-slate-900">Chưa có dữ liệu giao dịch ZaloPay</p>
          <p className="mt-2 text-sm text-slate-600">
            Trang này chỉ hiển thị kết quả sau khi bạn thanh toán trên cổng ZaloPay và được chuyển về
            kèm mã giao dịch (<span className="font-mono text-xs">app_trans_id</span>). Nếu bạn mở
            trực tiếp URL này sẽ không có thông tin để xác minh.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/courses" className="btn-primary">
              Xem khóa học
            </Link>
            <Link href="/my-courses" className="btn-secondary">
              Khóa học của tôi
            </Link>
          </div>
        </div>
      )}

      {hasCallbackParams && loading && !result && !error && (
        <p className="mt-6 text-sm text-slate-500">Đang xác thực giao dịch ZaloPay...</p>
      )}

      {hasCallbackParams && error && (
        <div className="card mt-6 border-rose-200 p-6 text-rose-700">
          <p className="font-semibold">Không thể xác minh giao dịch lúc này.</p>
          <p className="mt-1 text-sm">{error}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/my-courses" className="btn-secondary">
              Về khóa học của tôi
            </Link>
            <Link href="/courses" className="btn-ghost">
              Quay lại sàn khóa học
            </Link>
          </div>
        </div>
      )}

      {hasCallbackParams && result && (
        <div className={`card mt-6 p-6 ${result.paid ? 'border-emerald-200' : 'border-rose-200'}`}>
          <p className={`text-lg font-semibold ${result.paid ? 'text-emerald-700' : 'text-rose-700'}`}>
            {result.paid ? 'Thanh toán thành công' : 'Thanh toán không thành công'}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {result.paid
              ? result.payment.paymentType === 'COURSE_PURCHASE'
                ? 'Đơn mua khóa học đã được ghi nhận. Bạn có thể vào học ngay.'
                : 'Đơn chứng chỉ NFT đã được ghi nhận. Chứng chỉ sẽ hiển thị trong mục Chứng chỉ của tôi.'
              : 'ZaloPay chưa xác nhận giao dịch thành công. Bạn có thể thử thanh toán lại từ trang khóa học.'}
          </p>

          {!result.validSignature && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Chữ ký phản hồi ZaloPay chưa hợp lệ. Hệ thống sẽ không ghi nhận thanh toán cho đến khi xác thực thành công.
            </div>
          )}

          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">Mã đơn</dt>
              <dd className="font-mono text-xs">{result.payment.reference}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Trạng thái</dt>
              <dd className="font-medium">{labelPaymentStatus(result.payment.status)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Loại thanh toán</dt>
              <dd className="font-medium">{labelPaymentType(result.payment.paymentType)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Xác thực chữ ký</dt>
              <dd className="font-medium">{result.validSignature ? 'Hợp lệ' : 'Không hợp lệ'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Doanh thu gộp</dt>
              <dd className="font-medium">{formatPrice(result.payment.grossAmount, result.payment.currency)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Phí nền tảng</dt>
              <dd className="font-medium">{formatPrice(result.payment.platformFeeAmount, result.payment.currency)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Doanh thu giảng viên</dt>
              <dd className="font-medium">
                {formatPrice(result.payment.instructorRevenueAmount, result.payment.currency)}
              </dd>
            </div>
            {result.payment.certificateTier && (
              <div>
                <dt className="text-slate-500">Gói chứng chỉ</dt>
                <dd className="font-medium">{labelCertificateTier(result.payment.certificateTier)}</dd>
              </div>
            )}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {result.payment.paymentType === 'COURSE_PURCHASE' ? (
              <Link href="/my-courses" className="btn-primary">
                Vào khóa học của tôi
              </Link>
            ) : (
              <Link href="/my-certificates" className="btn-primary">
                Xem chứng chỉ NFT
              </Link>
            )}
            <Link href="/my-courses" className="btn-secondary">
              Theo dõi khóa học
            </Link>
            <Link href="/courses" className="btn-ghost">
              Tiếp tục xem khóa học
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

export default function ZaloPayReturnPage() {
  return (
    <div className="section-shell py-12" data-testid="zalopay-return-page">
      <h1 className="font-[var(--font-display)] text-3xl font-bold text-slate-900">
        Kết quả thanh toán ZaloPay
      </h1>
      <Suspense
        fallback={
          <p className="mt-6 text-sm text-slate-500">Đang tải thông tin giao dịch...</p>
        }
      >
        <ZaloPayReturnContent />
      </Suspense>
    </div>
  );
}
