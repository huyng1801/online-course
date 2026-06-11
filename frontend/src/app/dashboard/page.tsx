'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthGuard } from '@/components/auth-guard';
import { enrollmentsApi } from '@/lib/api/enrollments';
import { certificatesApi } from '@/lib/api/certificates';
import { useAuthStore } from '@/lib/auth/store';
import { labelEnrollmentStatus } from '@/lib/enum-labels';
import type { Enrollment, Certificate } from '@/types/api';
import { ProgressBar } from '@/components/progress-bar';
import { EmptyState } from '@/components/empty-state';
import { PageShell } from '@/components/page-shell';
import { LoadingState } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

export default function DashboardPage() {
  return (
    <AuthGuard>
      <DashboardContent />
    </AuthGuard>
  );
}

function DashboardContent() {
  const user = useAuthStore((s) => s.user)!;
  const [enrollments, setEnrollments] = useState<Enrollment[] | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [error, setError] = useState(false);

  async function load() {
    setError(false);
    try {
      const [e, c] = await Promise.all([
        enrollmentsApi.myEnrollments(),
        certificatesApi.myCertificates().catch(() => []),
      ]);
      setEnrollments(e);
      setCertificates(c);
    } catch {
      setError(true);
      setEnrollments([]);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (enrollments === null) {
    return (
      <PageShell title={`Xin chào, ${user.fullName}`} subtitle="Tổng quan học tập của bạn." testId="dashboard-page">
        <LoadingState />
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell title={`Xin chào, ${user.fullName}`} subtitle="Tổng quan học tập của bạn." testId="dashboard-page">
        <ErrorState hint="Không thể tải dữ liệu học tập." onRetry={() => void load()} />
      </PageShell>
    );
  }

  return (
    <PageShell title={`Xin chào, ${user.fullName}`} subtitle="Tổng quan học tập của bạn." testId="dashboard-page">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Khóa đang học" value={enrollments.filter((e) => e.status === 'ACTIVE').length} />
        <StatCard label="Khóa hoàn thành" value={enrollments.filter((e) => e.status === 'COMPLETED').length} />
        <StatCard label="Chứng chỉ" value={certificates.length} />
      </div>

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900">Khóa học của tôi</h2>
          <Link href="/my-courses" className="text-sm font-medium text-brand-600 hover:underline">
            Xem tất cả
          </Link>
        </div>
        {enrollments.length === 0 ? (
          <EmptyState
            title="Bạn chưa đăng ký khóa nào"
            hint="Khám phá sàn khóa học để bắt đầu hành trình học tập."
            actionHref="/courses"
            actionLabel="Khám phá khóa học"
            icon="📚"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {enrollments.slice(0, 6).map((e) => (
              <EnrollmentCard key={e.id} enrollment={e} />
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-5 transition hover:shadow-md">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function EnrollmentCard({ enrollment }: { enrollment: Enrollment }) {
  const statusClass =
    enrollment.status === 'COMPLETED' ? 'badge-green' : enrollment.status === 'ACTIVE' ? 'badge-blue' : 'badge-slate';

  return (
    <Link href={`/learn/${enrollment.courseId}`} className="card block p-5 transition hover:shadow-lg">
      <p className="text-sm font-medium text-slate-900">{enrollment.course?.title ?? 'Khóa học'}</p>
      <div className="mt-3">
        <ProgressBar value={enrollment.progress} />
        <p className="mt-1 text-xs text-slate-500">{enrollment.progress}% hoàn thành</p>
      </div>
      <p className="mt-3">
        <span className={statusClass}>{labelEnrollmentStatus(enrollment.status)}</span>
      </p>
    </Link>
  );
}
