import Link from 'next/link';

import type { Course } from '@/types/api';
import { labelCourseStatus } from '@/lib/enum-labels';
import { formatPrice } from '@/lib/utils';

export function CourseCard({ course }: { course: Course }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      data-testid={`course-card-${course.slug}`}
      className="card group flex h-full flex-col overflow-hidden border-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-xl"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        {course.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">Chưa có ảnh</div>
        )}
        <div className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
          {labelCourseStatus(course.status)}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-base font-semibold text-slate-900">{course.title}</h3>
          <span className="rounded-xl bg-brand-50 px-2 py-1 text-sm font-bold text-brand-700">
            {formatPrice(course.price)}
          </span>
        </div>

        <p className="line-clamp-2 text-sm text-slate-600">{course.description}</p>

        <div className="mt-auto space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <p>Giảng viên: {course.teacher?.fullName ?? 'Đang cập nhật'}</p>
            {course.teacher?.isInstructorVerified ? (
              <span className="badge-green">Giảng viên đã xác thực</span>
            ) : null}
          </div>
          <p>
            {course._count?.lessons ?? 0} bài học · {course._count?.enrollments ?? 0} học viên
          </p>
          <p className="text-brand-700">Học xong để mở quyền mua chứng chỉ NFT: 99k / 199k / 299k</p>
        </div>
      </div>
    </Link>
  );
}
