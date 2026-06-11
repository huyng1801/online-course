'use client';

import { useEffect, useState } from 'react';

import { CourseCard } from '@/components/course-card';
import { EmptyState } from '@/components/empty-state';
import { coursesApi } from '@/lib/api/courses';
import type { Course } from '@/types/api';

export default function CoursesPage() {
  const [items, setItems] = useState<Course[] | null>(null);
  const [search, setSearch] = useState('');
  const [submitted, setSubmitted] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await coursesApi.list({
          limit: 24,
          status: 'PUBLISHED',
          search: submitted || undefined,
        });
        if (!cancelled) setItems(data);
      } catch {
        if (!cancelled) setItems([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [submitted]);

  return (
    <div className="section-shell py-10">
      <div className="glass-card mb-8 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-[var(--font-display)] text-3xl font-bold text-slate-900">Sàn khóa học</h1>
            <p className="mt-2 text-sm text-slate-600">
              Học miễn phí hoặc trả phí theo từng khóa. Chứng chỉ NFT mua riêng theo từng gói.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(search.trim());
            }}
            className="flex w-full gap-2 sm:w-auto"
            data-testid="courses-search-form"
          >
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm khóa học..."
              className="input min-w-[240px]"
              data-testid="courses-search-input"
            />
            <button type="submit" className="btn-primary" data-testid="courses-search-submit">
              Tìm
            </button>
          </form>
        </div>
      </div>

      {items === null ? (
        <p className="text-slate-500">Đang tải...</p>
      ) : items.length === 0 ? (
        <EmptyState title="Không tìm thấy khóa học" hint="Thử từ khóa khác hoặc quay lại sau." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
