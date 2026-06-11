'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import { AuthGuard } from '@/components/auth-guard';
import { EmptyState } from '@/components/empty-state';
import { notificationsApi } from '@/lib/api/notifications';
import { NOTIFICATION_TYPE_LABELS } from '@/lib/enum-labels';
import { cn } from '@/lib/utils';
import type { Notification, NotificationListMeta, NotificationType } from '@/types/api';

const TYPE_BADGE: Record<NotificationType, string> = {
  PAYMENT_SUCCEEDED: 'bg-emerald-100 text-emerald-700',
  COURSE_APPROVED: 'bg-blue-100 text-blue-700',
  COURSE_REJECTED: 'bg-rose-100 text-rose-700',
  COURSE_ARCHIVED: 'bg-slate-200 text-slate-700',
  COURSE_SUBMITTED_FOR_REVIEW: 'bg-amber-100 text-amber-700',
  COURSE_RESUBMITTED_FOR_REVIEW: 'bg-amber-100 text-amber-700',
  CERTIFICATE_ISSUED: 'bg-violet-100 text-violet-700',
  REVIEW_RECEIVED: 'bg-amber-100 text-amber-700',
  INSTRUCTOR_VERIFIED: 'bg-emerald-100 text-emerald-700',
  INSTRUCTOR_UNVERIFIED: 'bg-rose-100 text-rose-700',
};

function deriveLink(n: Notification): string | null {
  const data = (n.data ?? {}) as Record<string, unknown>;
  const courseId = typeof data.courseId === 'string' ? data.courseId : null;
  const slug = typeof data.courseSlug === 'string' ? data.courseSlug : null;
  switch (n.type) {
    case 'PAYMENT_SUCCEEDED':
      if (courseId) return `/learn/${courseId}`;
      if (slug) return `/courses/${slug}`;
      return '/dashboard';
    case 'COURSE_APPROVED':
    case 'COURSE_REJECTED':
    case 'COURSE_ARCHIVED':
    case 'COURSE_SUBMITTED_FOR_REVIEW':
    case 'COURSE_RESUBMITTED_FOR_REVIEW':
      return '/teacher/courses';
    case 'CERTIFICATE_ISSUED':
      return '/my-certificates';
    case 'REVIEW_RECEIVED':
      return slug ? `/courses/${slug}` : '/teacher/analytics';
    case 'INSTRUCTOR_VERIFIED':
    case 'INSTRUCTOR_UNVERIFIED':
      return '/profile';
    default:
      return null;
  }
}

export default function NotificationsPage() {
  return (
    <AuthGuard>
      <NotificationsContent />
    </AuthGuard>
  );
}

function NotificationsContent() {
  const [items, setItems] = useState<Notification[]>([]);
  const [meta, setMeta] = useState<NotificationListMeta | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.mine({ unreadOnly, take: 50 });
      setItems(res.data);
      setMeta(res.meta ?? null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không tải được thông báo');
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(n: Notification) {
    if (n.readAt) return;
    try {
      await notificationsApi.markRead(n.id);
      setItems((prev) =>
        prev.map((it) => (it.id === n.id ? { ...it, readAt: new Date().toISOString() } : it)),
      );
      setMeta((m) => (m ? { ...m, unread: Math.max(0, m.unread - 1) } : m));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không cập nhật được');
    }
  }

  async function markAll() {
    try {
      const res = await notificationsApi.markAllRead();
      toast.success(`Đã đánh dấu ${res.updated} thông báo`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không cập nhật được');
    }
  }

  async function remove(id: string) {
    try {
      await notificationsApi.remove(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không xóa được');
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8" data-testid="notifications-page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Thông báo</h1>
          <p className="mt-1 text-sm text-slate-500">
            Cập nhật các sự kiện quan trọng: thanh toán, kiểm duyệt khóa học, chứng chỉ và đánh giá mới.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              data-testid="notifications-unread-only"
            />
            Chỉ hiện chưa đọc
          </label>
          <button
            type="button"
            className="btn-secondary"
            onClick={markAll}
            disabled={!meta || meta.unread === 0}
            data-testid="notifications-mark-all-read"
          >
            Đánh dấu đã đọc
          </button>
        </div>
      </div>

      {meta && (
        <div className="mt-4 flex items-center gap-3 text-xs text-slate-500">
          <span>Tổng: {meta.total}</span>
          <span>•</span>
          <span>Chưa đọc: {meta.unread}</span>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {loading && (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
            Đang tải...
          </div>
        )}
        {!loading && items.length === 0 && (
          <EmptyState
            title="Chưa có thông báo nào"
            hint="Các sự kiện hệ thống sẽ hiển thị tại đây khi bạn học, mua khóa học hoặc nhận chứng chỉ."
            actionHref="/courses"
            actionLabel="Khám phá khóa học"
          />
        )}
        {!loading &&
          items.map((n) => {
            const href = deriveLink(n);
            return (
              <div
                key={n.id}
                className={cn(
                  'rounded-xl border border-slate-200 bg-white p-4 shadow-sm',
                  !n.readAt && 'border-blue-200 bg-blue-50/30',
                )}
                data-testid="notification-row"
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                      TYPE_BADGE[n.type],
                    )}
                  >
                    {NOTIFICATION_TYPE_LABELS[n.type]}
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <h2 className="mt-2 text-sm font-semibold text-slate-900">{n.title}</h2>
                <p className="mt-1 text-sm text-slate-600">{n.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  {href && (
                    <Link href={href} className="font-medium text-brand-600 hover:underline" onClick={() => markRead(n)}>
                      Mở chi tiết
                    </Link>
                  )}
                  {!n.readAt && (
                    <button
                      type="button"
                      onClick={() => markRead(n)}
                      className="font-medium text-slate-500 hover:text-slate-700"
                    >
                      Đánh dấu đã đọc
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(n.id)}
                    className="font-medium text-rose-500 hover:text-rose-700"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
