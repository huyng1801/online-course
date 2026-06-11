'use client';

import { useEffect, useState } from 'react';

import { AuthGuard } from '@/components/auth-guard';
import { analyticsApi } from '@/lib/api/analytics';
import { labelCourseStatus } from '@/lib/enum-labels';
import { formatPrice } from '@/lib/utils';
import type { TeacherAnalyticsOverview } from '@/types/api';

export default function TeacherAnalyticsPage() {
  return (
    <AuthGuard roles={['TEACHER', 'ADMIN']}>
      <TeacherAnalyticsContent />
    </AuthGuard>
  );
}

function TeacherAnalyticsContent() {
  const [data, setData] = useState<TeacherAnalyticsOverview | null>(null);

  useEffect(() => {
    analyticsApi.teacherOverview().then(setData).catch(() => setData(null));
  }, []);

  if (!data) {
    return <div className="section-shell py-10">Đang tải số liệu phân tích...</div>;
  }

  return (
    <div className="section-shell py-10" data-testid="teacher-analytics-page">
      <h1 className="font-[var(--font-display)] text-3xl font-bold text-slate-900">Phân tích doanh thu giảng viên</h1>
      <p className="mt-2 text-sm text-slate-500">Theo dõi doanh thu gộp, phí nền tảng, doanh thu thực nhận và breakdown theo từng loại giao dịch.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="teacher-analytics-summary">
        <Stat label="Khóa học" value={data.courses.total} hint={`${data.courses.published} đã xuất bản`} />
        <Stat label="Học viên" value={data.enrollments.total} hint={`${data.enrollments.completed} hoàn thành`} />
        <Stat label="Doanh thu gộp" value={formatPrice(data.revenue.gross)} hint={`${data.revenue.paidOrders} đơn đã thanh toán`} />
        <Stat
          label="Doanh thu thực nhận"
          value={formatPrice(data.revenue.instructorNet)}
          hint={`${data.courses.pendingReview} khóa đang chờ duyệt`}
        />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900">Phân rã doanh thu</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <Metric label="Tổng doanh thu gộp" value={formatPrice(data.revenue.gross)} />
            <Metric label="Phí nền tảng" value={formatPrice(data.revenue.platformFee)} />
            <Metric label="Doanh thu thực nhận" value={formatPrice(data.revenue.instructorNet)} />
            <Metric label="Đơn chứng chỉ NFT" value={data.revenue.breakdown.certificate.paidOrders} />
          </dl>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <BreakdownCard
              title="Mua khóa học"
              gross={data.revenue.breakdown.course.gross}
              fee={data.revenue.breakdown.course.platformFee}
              net={data.revenue.breakdown.course.instructorNet}
              orders={data.revenue.breakdown.course.paidOrders}
            />
            <BreakdownCard
              title="Chứng chỉ NFT"
              gross={data.revenue.breakdown.certificate.gross}
              fee={data.revenue.breakdown.certificate.platformFee}
              net={data.revenue.breakdown.certificate.instructorNet}
              orders={data.revenue.breakdown.certificate.paidOrders}
            />
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900">Học tập & chứng chỉ</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <Metric label="Đăng ký đang học" value={data.enrollments.active} />
            <Metric label="Đăng ký hoàn thành" value={data.enrollments.completed} />
            <Metric label="Chứng chỉ đã cấp" value={data.certificates.issued} />
            <Metric label="Điểm test trung bình" value={Math.round(data.tests.averageScore)} />
            <Metric label="Điểm nội dung trung bình" value={data.reviews.averageContentRating.toFixed(1)} />
            <Metric label="Điểm giảng viên trung bình" value={data.reviews.averageInstructorRating.toFixed(1)} />
          </dl>

          <h3 className="mt-6 text-sm font-semibold text-slate-900">Khóa học gần đây</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {data.recentCourses.map((course) => (
              <div
                key={course.id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
                data-testid="teacher-recent-course-item"
              >
                <div>
                  <p className="font-medium text-slate-900">{course.title}</p>
                  <p className="text-xs text-slate-500">{labelCourseStatus(course.status)}</p>
                </div>
                <span className="font-semibold text-brand-700">{formatPrice(course.price)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <dt className="text-xs uppercase text-slate-500">{label}</dt>
      <dd className="mt-1 text-xl font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function BreakdownCard({
  title,
  gross,
  fee,
  net,
  orders,
}: {
  title: string;
  gross: string;
  fee: string;
  net: string;
  orders: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 text-sm">
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-2 text-slate-600">Số đơn: {orders}</p>
      <p className="text-slate-600">Doanh thu gộp: {formatPrice(gross)}</p>
      <p className="text-slate-600">Phí nền tảng: {formatPrice(fee)}</p>
      <p className="font-semibold text-brand-700">Thực nhận: {formatPrice(net)}</p>
    </div>
  );
}
