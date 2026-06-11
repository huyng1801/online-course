'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { CourseCard } from '@/components/course-card';
import { coursesApi } from '@/lib/api/courses';
import type { Course } from '@/types/api';

const metrics = [
  { label: 'Gói chứng chỉ NFT', value: '3' },
  { label: 'Hoa hồng nền tảng', value: '20%' },
  { label: 'Xác minh công khai', value: '24/7' },
];

export default function HomePage() {
  const [featured, setFeatured] = useState<Course[]>([]);

  useEffect(() => {
    coursesApi
      .list({ limit: 6, status: 'PUBLISHED' })
      .then((r: { data: Course[] }) => setFeatured(r.data))
      .catch(() => setFeatured([]));
  }, []);

  return (
    <div>
      <section className="section-shell py-12 sm:py-16 lg:py-20">
        <div className="glass-card overflow-hidden p-8 sm:p-12">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-brand-700">Sàn khóa học + Chứng chỉ NFT</p>
              <h1 className="mt-3 font-[var(--font-display)] text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
                Học giá rẻ hoặc miễn phí, chỉ trả phí khi cần chứng chỉ NFT chống giả
              </h1>
              <p className="mt-5 max-w-2xl text-base text-slate-600">
                Khóa học do giảng viên tự đăng bán, nền tảng thu hoa hồng 20%. Chứng chỉ là NFT không thể chuyển nhượng, có xác minh công khai và bằng chứng dành cho nhà tuyển dụng ở gói nâng cao.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/courses" className="btn-primary">
                  Khám phá sàn khóa học
                </Link>
                <Link href="/certificates/verify" className="btn-secondary">
                  Xác minh chứng chỉ
                </Link>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {metrics.map((item) => (
                <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">{item.label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell pb-4">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-[var(--font-display)] text-2xl font-bold text-slate-900">Khóa học nổi bật</h2>
            <p className="text-sm text-slate-500">Danh sách đã duyệt, sẵn sàng mở bán trên sàn khóa học.</p>
          </div>
          <Link href="/courses" className="text-sm font-semibold text-brand-700 hover:underline">
            Xem tất cả
          </Link>
        </div>

        {featured.length === 0 ? (
          <p className="text-slate-500">Chưa có khóa học nào được xuất bản.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
