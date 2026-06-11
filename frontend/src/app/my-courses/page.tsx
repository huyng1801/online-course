'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthGuard } from '@/components/auth-guard';
import { enrollmentsApi } from '@/lib/api/enrollments';
import { ProgressBar } from '@/components/progress-bar';
import { labelEnrollmentStatus } from '@/lib/enum-labels';
import type { Enrollment } from '@/types/api';
import { EmptyState } from '@/components/empty-state';
import { PageShell } from '@/components/page-shell';
import { LoadingState } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';

export default function MyCoursesPage() {
  return (
    <AuthGuard>
      <MyCoursesContent />
    </AuthGuard>
  );
}

function MyCoursesContent() {
  const [items, setItems] = useState<Enrollment[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');

  async function load() {
    setError(false);
    try {
      setItems(await enrollmentsApi.myEnrollments());
    } catch {
      setError(true);
      setItems([]);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered =
    items?.filter((e) => (filter === 'ALL' ? true : e.status === filter)) ?? [];

  if (items === null) {
    return (
      <PageShell title="Khóa học của tôi" subtitle="Theo dõi tiến độ từng khóa và quay lại bài học đang học dở." testId="my-courses-page">
        <LoadingState />
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell title="Khóa học của tôi" subtitle="Theo dõi tiến độ từng khóa và quay lại bài học đang học dở." testId="my-courses-page">
        <ErrorState onRetry={() => void load()} />
      </PageShell>
    );
  }

  return (
    <PageShell title="Khóa học của tôi" subtitle="Theo dõi tiến độ từng khóa và quay lại bài học đang học dở." testId="my-courses-page">
      {items.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Lọc khóa học">
          {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              data-testid={`my-courses-filter-${key.toLowerCase()}`}
              onClick={() => setFilter(key)}
              className={
                filter === key
                  ? 'btn-primary btn-sm'
                  : 'btn-secondary btn-sm'
              }
            >
              {key === 'ALL' ? 'Tất cả' : key === 'ACTIVE' ? 'Đang học' : 'Hoàn thành'}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="col-span-full">
            <EmptyState
              title={items.length === 0 ? 'Bạn chưa đăng ký khóa học nào' : 'Không có khóa học trong bộ lọc này'}
              hint="Khám phá sàn khóa học để bắt đầu học ngay."
              actionHref="/courses"
              actionLabel="Khám phá khóa học"
              icon="🎓"
            />
          </div>
        ) : (
          filtered.map((e) => (
            <Link
              key={e.id}
              href={`/learn/${e.courseId}`}
              className="card block p-5 transition hover:shadow-lg"
              data-testid={`my-course-card-${e.courseId}`}
            >
              <p className="text-base font-semibold text-slate-900">{e.course?.title ?? 'Khóa học'}</p>
              <div className="mt-3">
                <ProgressBar value={e.progress} />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {e.progress}% — {labelEnrollmentStatus(e.status)}
              </p>
            </Link>
          ))
        )}
      </div>
    </PageShell>
  );
}
