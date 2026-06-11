'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { AuthGuard } from '@/components/auth-guard';
import { coursesApi } from '@/lib/api/courses';
import { useAuthStore } from '@/lib/auth/store';
import { labelCourseStatus } from '@/lib/enum-labels';
import type { Course } from '@/types/api';
import { formatPrice } from '@/lib/utils';
import { EmptyState } from '@/components/empty-state';

export default function TeacherCoursesPage() {
  return (
    <AuthGuard roles={['TEACHER', 'ADMIN']}>
      <TeacherCoursesContent />
    </AuthGuard>
  );
}

function TeacherCoursesContent() {
  const me = useAuthStore((s) => s.user)!;
  const mountedRef = useRef(true);
  const [items, setItems] = useState<Course[] | null>(null);
  const canAutoApprove = Boolean(me.role === 'ADMIN' || me.autoApproveCourses);

  async function load() {
    const { data } = await coursesApi.list({ teacherId: me.id, limit: 50 });
    if (!mountedRef.current) return;
    setItems(data);
  }
  useEffect(() => {
    mountedRef.current = true;
    load().catch((err) => {
      if (err instanceof Error) {
        const msg = err.message.toLowerCase();
        if (msg.includes('canceled') || msg.includes('aborted')) return;
      }
      toast.error(err instanceof Error ? err.message : 'Không tải được khóa học');
    });
    return () => {
      mountedRef.current = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleDelete(id: string) {
    if (!confirm('Xóa khóa học này?')) return;
    try {
      await coursesApi.remove(id);
      toast.success('Đã xóa');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xóa thất bại');
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Khóa học của tôi (giảng viên)</h1>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý khóa học, theo dõi trạng thái kiểm duyệt và điều hướng nhanh tới màn chỉnh sửa chi tiết.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/teacher/analytics" className="btn-secondary">
            Phân tích doanh thu
          </Link>
          <Link href="/teacher/courses/new" className="btn-primary">
            + Tạo khóa học
          </Link>
        </div>
      </div>

      <div
        className={`mb-6 rounded-2xl border p-4 text-sm ${
          canAutoApprove
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
            : 'border-sky-200 bg-sky-50 text-sky-900'
        }`}
      >
        {canAutoApprove
          ? 'Tài khoản của bạn đang bật tự duyệt. Khóa học mới có thể xuất bản ngay sau khi gửi.'
          : me.isInstructorVerified
            ? 'Tài khoản của bạn đã được xác thực nhưng vẫn đi theo quy trình kiểm duyệt thủ công.'
            : 'Tài khoản chưa được xác thực. Khóa học gửi lên sẽ nằm trong hàng chờ duyệt cho đến khi được phê duyệt.'}
      </div>

      {items === null ? (
        <p>Đang tải…</p>
      ) : items.length === 0 ? (
        <EmptyState
          title="Bạn chưa tạo khóa học nào"
          hint="Tạo khóa học đầu tiên để bắt đầu bán và theo dõi doanh thu."
          actionHref="/teacher/courses/new"
          actionLabel="Tạo khóa học"
        />
      ) : (
        <div>
          <div className="space-y-3 md:hidden">
            {items.map((c) => (
              <article key={c.id} className="card p-4" data-testid={`teacher-course-card-${c.id}`}>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-slate-900">{c.title}</h2>
                  <span className="badge-blue">{labelCourseStatus(c.status)}</span>
                </div>
                <p className="mt-3 text-sm font-semibold text-brand-700">{formatPrice(c.price)}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/teacher/courses/${c.id}`}
                    className="btn-secondary"
                    data-testid={`teacher-course-edit-${c.id}`}
                  >
                    Sửa
                  </Link>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="btn-danger"
                    data-testid={`teacher-course-delete-${c.id}`}
                  >
                    Xóa
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="card hidden overflow-hidden md:block">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tiêu đề</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Giá</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((c) => (
                  <tr key={c.id} data-testid={`teacher-course-row-${c.id}`}>
                    <td className="px-4 py-3 font-medium">{c.title}</td>
                    <td className="px-4 py-3">
                      <span className="badge-blue">{labelCourseStatus(c.status)}</span>
                    </td>
                    <td className="px-4 py-3">{formatPrice(c.price)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/teacher/courses/${c.id}`}
                        className="btn-secondary mr-2"
                        data-testid={`teacher-course-edit-${c.id}`}
                      >
                        Sửa
                      </Link>
                      <button
                        onClick={() => handleDelete(c.id)}
                        className="btn-danger"
                        data-testid={`teacher-course-delete-${c.id}`}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
