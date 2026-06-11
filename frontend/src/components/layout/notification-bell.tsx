'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuthStore } from '@/lib/auth/store';
import { notificationsApi } from '@/lib/api/notifications';
import { NOTIFICATION_TYPE_LABELS } from '@/lib/enum-labels';
import { cn } from '@/lib/utils';
import type { Notification, NotificationType } from '@/types/api';

const POLL_INTERVAL_MS = 30_000;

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

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  const diffSec = Math.max(1, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return `${diffSec} giây`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} giờ`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} ngày`;
}

export function NotificationBell() {
  const user = useAuthStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const refreshCount = useCallback(async () => {
    try {
      const res = await notificationsApi.unreadCount();
      setUnread(res.unread);
    } catch {
      // Ignore polling errors silently.
    }
  }, []);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.mine({ take: 10 });
      setItems(res.data);
      if (res.meta) setUnread(res.meta.unread);
    } catch {
      // ignored
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setUnread(0);
      return;
    }
    refreshCount();
    const id = window.setInterval(refreshCount, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [user, refreshCount]);

  useEffect(() => {
    if (!open) return;
    loadList();
  }, [open, loadList]);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  async function handleItemClick(n: Notification) {
    if (!n.readAt) {
      try {
        await notificationsApi.markRead(n.id);
        setItems((prev) =>
          prev.map((it) => (it.id === n.id ? { ...it, readAt: new Date().toISOString() } : it)),
        );
        setUnread((c) => Math.max(0, c - 1));
      } catch {
        // ignored
      }
    }
    setOpen(false);
  }

  async function markAll() {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) =>
        prev.map((it) => (it.readAt ? it : { ...it, readAt: new Date().toISOString() })),
      );
      setUnread(0);
    } catch {
      // ignored
    }
  }

  if (!user) return null;

  return (
    <div className="relative" ref={wrapperRef} data-testid="notification-bell">
      <button
        type="button"
        aria-label="Thông báo"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
        onClick={() => setOpen((v) => !v)}
        data-testid="notification-bell-button"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M15 17h5l-1.4-1.4A7 7 0 0 1 17 11V8A5 5 0 0 0 7 8v3a7 7 0 0 1-1.6 4.6L4 17h5" />
          <path d="M9 17a3 3 0 0 0 6 0" />
        </svg>
        {unread > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold leading-4 text-white"
            data-testid="notification-unread-badge"
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
          role="dialog"
          aria-label="Thông báo"
          data-testid="notification-dropdown"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="text-sm font-semibold text-slate-900">Thông báo</span>
            <button
              type="button"
              onClick={markAll}
              disabled={unread === 0}
              className="text-xs font-medium text-brand-600 disabled:cursor-not-allowed disabled:text-slate-400"
            >
              Đánh dấu đã đọc
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && (
              <div className="px-4 py-6 text-center text-sm text-slate-500">Đang tải...</div>
            )}
            {!loading && items.length === 0 && (
              <div className="px-4 py-6 text-center text-sm text-slate-500">
                Chưa có thông báo nào
              </div>
            )}
            {!loading &&
              items.map((n) => {
                const href = deriveLink(n);
                const inner = (
                  <div
                    className={cn(
                      'flex flex-col gap-1 border-b border-slate-100 px-4 py-3 last:border-b-0 hover:bg-slate-50',
                      !n.readAt && 'bg-blue-50/40',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                          TYPE_BADGE[n.type],
                        )}
                      >
                        {NOTIFICATION_TYPE_LABELS[n.type]}
                      </span>
                      <span className="text-xs text-slate-400">{formatRelative(n.createdAt)}</span>
                    </div>
                    <span className="text-sm font-medium text-slate-900">{n.title}</span>
                    <span className="text-xs leading-relaxed text-slate-600">{n.body}</span>
                  </div>
                );
                return href ? (
                  <Link
                    key={n.id}
                    href={href}
                    onClick={() => handleItemClick(n)}
                    className="block"
                    data-testid="notification-item"
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleItemClick(n)}
                    className="block w-full text-left"
                    data-testid="notification-item"
                  >
                    {inner}
                  </button>
                );
              })}
          </div>

          <div className="border-t border-slate-100 px-4 py-2 text-center">
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Xem tất cả
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
