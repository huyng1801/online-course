'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { adminApi } from '@/lib/api/admin';
import {
  COURSE_STATUS_LABELS,
  labelCourseModerationAction,
  labelCourseStatus,
} from '@/lib/enum-labels';
import type { Course, CourseModerationLog, CourseStatus } from '@/types/api';
import { formatPrice } from '@/lib/utils';

export default function AdminCoursesPage() {
  return (
    <AuthGuard roles={['ADMIN']}>
      <Content />
    </AuthGuard>
  );
}

function Content() {
  const [items, setItems] = useState<Course[]>([]);
  const [logs, setLogs] = useState<CourseModerationLog[]>([]);
  const [status, setStatus] = useState<CourseStatus | ''>('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingCourseId, setSavingCourseId] = useState<string | null>(null);

  async function load() {
    const [courses, moderationLogs] = await Promise.all([
      adminApi.listCourses((status || undefined) as CourseStatus | undefined),
      adminApi.moderationLogs().catch(() => []),
    ]);
    setItems(courses);
    setLogs(moderationLogs);
  }

  useEffect(() => {
    load().catch(() => setItems([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function moderate(courseId: string, nextStatus: CourseStatus) {
    try {
      setSavingCourseId(courseId);
      await adminApi.moderateCourse(courseId, {
        status: nextStatus,
        note: notes[courseId]?.trim() || undefined,
      });
      toast.success('Đã cập nhật kiểm duyệt');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi');
    } finally {
      setSavingCourseId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10" data-testid="admin-courses-page">
      <h1 className="text-2xl font-semibold">Khóa học (toàn hệ thống)</h1>
      <p className="mt-2 text-sm text-slate-500">
        Ưu tiên xử lý hàng chờ duyệt, xem dấu hiệu giảng viên đã xác thực và ghi lại quyết định kiểm duyệt có chú thích.
      </p>
      <select
        className="input mt-4 w-full sm:w-56"
        data-testid="admin-course-status-filter"
        value={status}
        onChange={(e) => setStatus(e.target.value as CourseStatus | '')}
      >
        <option value="">Tất cả trạng thái</option>
        <option value="PENDING_REVIEW">Chờ duyệt</option>
        <option value="DRAFT">Bản nháp</option>
        <option value="PUBLISHED">Đã xuất bản</option>
        <option value="ARCHIVED">Đã lưu trữ</option>
      </select>

      <div className="mt-6 space-y-3">
        {items.map((course) => (
          <article
            key={course.id}
            className="card p-4"
            data-testid={`admin-course-card-${course.slug}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{course.title}</h2>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span className={course.status === 'PENDING_REVIEW' ? 'badge-yellow' : 'badge-blue'}>
                    {labelCourseStatus(course.status)}
                  </span>
                  <span>Giảng viên: {course.teacher?.fullName ?? 'Đang cập nhật'}</span>
                  {course.teacher?.isInstructorVerified ? (
                    <span className="badge-green">Giảng viên đã xác thực</span>
                  ) : null}
                  {course.teacher?.autoApproveCourses ? <span className="badge-blue">Tự duyệt</span> : null}
                </div>
              </div>
              <p className="text-sm font-semibold text-brand-700">{formatPrice(course.price)}</p>
            </div>

            <label className="mt-4 block">
              <span className="label">Ghi chú kiểm duyệt</span>
              <textarea
                rows={3}
                className="input"
                value={notes[course.id] ?? ''}
                data-testid={`admin-course-note-${course.slug}`}
                onChange={(e) => setNotes((current) => ({ ...current, [course.id]: e.target.value }))}
                placeholder="Ghi rõ lý do duyệt, yêu cầu chỉnh sửa hoặc nguyên nhân gỡ khỏi sàn."
              />
            </label>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="btn-primary"
                data-testid={`admin-course-approve-${course.slug}`}
                disabled={savingCourseId === course.id}
                onClick={() => void moderate(course.id, 'PUBLISHED')}
              >
                Duyệt
              </button>
              <button
                className="btn-secondary"
                data-testid={`admin-course-reject-${course.slug}`}
                disabled={savingCourseId === course.id}
                onClick={() => void moderate(course.id, 'DRAFT')}
              >
                Trả về nháp
              </button>
              <button
                className="btn-danger"
                data-testid={`admin-course-archive-${course.slug}`}
                disabled={savingCourseId === course.id}
                onClick={() => void moderate(course.id, 'ARCHIVED')}
              >
                Gỡ khỏi sàn
              </button>
            </div>
          </article>
        ))}
      </div>

      <section className="card mt-8 p-6" data-testid="moderation-log-section">
        <h2 className="text-lg font-semibold text-slate-900">Lịch sử kiểm duyệt gần đây</h2>
        <div className="mt-4 divide-y divide-slate-100 text-sm">
          {logs.length === 0 && <p className="text-slate-500">Chưa có log kiểm duyệt.</p>}
          {logs.slice(0, 10).map((log) => (
            <div key={log.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{log.course?.title ?? log.courseId}</p>
                <span className="badge-slate">
                  {COURSE_STATUS_LABELS[log.fromStatus]} → {COURSE_STATUS_LABELS[log.toStatus]}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {labelCourseModerationAction(log.actionSource)} ·{' '}
                {log.actorUser?.fullName ?? 'Hệ thống'} · {new Date(log.createdAt).toLocaleString('vi-VN')}
              </p>
              {log.note && <p className="mt-1 text-sm text-slate-600">{log.note}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
