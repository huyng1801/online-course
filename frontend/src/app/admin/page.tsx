'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { AuthGuard } from '@/components/auth-guard';
import { adminApi, type AdminOverview } from '@/lib/api/admin';
import { LoadingState } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { PageShell } from '@/components/page-shell';
import { formatPrice } from '@/lib/utils';

export default function AdminHome() {
  return (
    <AuthGuard roles={['ADMIN']}>
      <Content />
    </AuthGuard>
  );
}

function Content() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState(false);

  async function load() {
    setError(false);
    try {
      setData(await adminApi.overview());
    } catch {
      setError(true);
      setData(null);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <PageShell
      title="Quản trị hệ thống"
      subtitle="Theo dõi người dùng, khóa học, thanh toán và chứng chỉ trên toàn nền tảng."
      testId="admin-overview-page"
    >
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/admin/users" className="btn-secondary">
          Người dùng
        </Link>
        <Link href="/admin/courses" className="btn-secondary">
          Khóa học
        </Link>
        <Link href="/admin/certificate-pricing" className="btn-secondary">
          Gói giá chứng chỉ
        </Link>
      </div>

      {data === null && !error && <LoadingState />}
      {error && <ErrorState onRetry={() => void load()} />}
      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="admin-overview-stats">
          <Stat
            title="Người dùng"
            testId="admin-stat-users"
            lines={[
              ['Tổng', data.users.total],
              ['Học viên', data.users.learners],
              ['Giảng viên', data.users.teachers],
              ['Quản trị', data.users.admins],
              ['Đã xác thực', data.users.verifiedTeachers],
              ['Tự duyệt', data.users.autoApprovedTeachers],
            ]}
          />
          <Stat
            title="Khóa học"
            testId="admin-stat-courses"
            lines={[
              ['Tổng', data.courses.total],
              ['Chờ duyệt', data.courses.pendingReview],
              ['Đã xuất bản', data.courses.published],
              ['Bản nháp', data.courses.draft],
              ['Lưu trữ', data.courses.archived],
            ]}
          />
          <Stat
            title="Đăng ký học"
            testId="admin-stat-enrollments"
            lines={[
              ['Tổng', data.enrollments.total],
              ['Đang học', data.enrollments.active],
              ['Hoàn thành', data.enrollments.completed],
            ]}
          />
          <Stat
            title="Chứng chỉ"
            testId="admin-stat-certificates"
            lines={[
              ['Tổng', data.certificates.total],
              ['Đã cấp', data.certificates.issued],
            ]}
          />
          <Stat
            title="Thanh toán"
            testId="admin-stat-payments"
            lines={[
              ['Tổng', data.payments.total],
              ['Đã thanh toán', data.payments.paid],
            ]}
          />
          <Stat
            title="Doanh thu"
            testId="admin-stat-revenue"
            lines={[
              ['Doanh thu gộp', formatPrice(data.revenue.gross)],
              ['Phí nền tảng', formatPrice(data.revenue.platformFee)],
              ['Doanh thu giảng viên', formatPrice(data.revenue.instructorNet)],
            ]}
          />
        </div>
      )}
    </PageShell>
  );
}

function Stat({
  title,
  lines,
  testId,
}: {
  title: string;
  lines: [string, string | number][];
  testId?: string;
}) {
  return (
    <div className="card p-5 transition hover:shadow-md" data-testid={testId}>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <dl className="mt-3 space-y-1 text-sm">
        {lines.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-slate-500">{k}</dt>
            <dd className="font-semibold text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
