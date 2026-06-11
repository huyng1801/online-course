'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

import { useAuthStore } from '@/lib/auth/store';
import { labelUserRole } from '@/lib/enum-labels';
import { cn } from '@/lib/utils';

import { NotificationBell } from './notification-bell';

export function Navbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const desktopNavItems = useMemo(() => {
    const common = [
      { href: '/courses', label: 'Khóa học' },
      { href: '/certificates/verify', label: 'Xác minh' },
    ];
    if (!user) return common;
    if (user.role === 'LEARNER') {
      return [
        ...common,
        { href: '/dashboard', label: 'Bảng điều khiển' },
        { href: '/my-courses', label: 'Khóa học của tôi' },
        { href: '/my-certificates', label: 'Chứng chỉ NFT' },
      ];
    }
    if (user.role === 'TEACHER') {
      return [
        ...common,
        { href: '/dashboard', label: 'Bảng điều khiển' },
        { href: '/teacher/courses', label: 'Giảng viên' },
        { href: '/teacher/analytics', label: 'Phân tích doanh thu' },
      ];
    }
    return [
      ...common,
      { href: '/dashboard', label: 'Bảng điều khiển' },
      { href: '/teacher/courses', label: 'Giảng viên' },
      { href: '/admin', label: 'Quản trị' },
    ];
  }, [user]);

  const mobileNavItems = useMemo(() => {
    const common = [
      { href: '/courses', label: 'Khóa học' },
      { href: '/certificates/verify', label: 'Xác minh' },
    ];
    if (!user) return common;

    if (user.role === 'LEARNER') {
      return [
        ...common,
        { href: '/dashboard', label: 'Bảng điều khiển' },
        { href: '/my-courses', label: 'Khóa học của tôi' },
        { href: '/my-certificates', label: 'Chứng chỉ NFT' },
        { href: '/wishlist', label: 'Yêu thích' },
        { href: '/notifications', label: 'Thông báo' },
        { href: '/profile', label: 'Hồ sơ' },
      ];
    }

    if (user.role === 'TEACHER') {
      return [
        ...common,
        { href: '/dashboard', label: 'Bảng điều khiển' },
        { href: '/teacher/courses', label: 'Giảng viên' },
        { href: '/teacher/analytics', label: 'Phân tích doanh thu' },
        { href: '/notifications', label: 'Thông báo' },
        { href: '/profile', label: 'Hồ sơ' },
      ];
    }

    return [
      ...common,
      { href: '/dashboard', label: 'Bảng điều khiển' },
      { href: '/teacher/courses', label: 'Giảng viên' },
      { href: '/admin', label: 'Quản trị' },
      { href: '/notifications', label: 'Thông báo' },
      { href: '/profile', label: 'Hồ sơ' },
    ];
  }, [user]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function onLogout() {
    await logout();
    router.push('/');
  }

  const onAuthPage = pathname === '/login' || pathname === '/register';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <div className="section-shell flex h-16 items-center justify-between gap-2">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-brand-600 text-white font-bold">
            OC
          </span>
          <div className="min-w-0">
            <p className="truncate font-[var(--font-display)] text-sm font-semibold tracking-wide text-slate-900">
              Sàn Khóa Học Trực Tuyến
            </p>
            <p className="hidden truncate text-xs text-slate-500 sm:block">Chứng chỉ NFT xác minh công khai</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {desktopNavItems.map((item) => (
            <NavLink key={item.href} href={item.href} active={pathname === item.href || pathname.startsWith(`${item.href}/`)}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
              aria-hidden="true"
            >
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>

          {user ? (
            <>
              <span className="hidden text-xs text-slate-600 xl:inline-flex">
                {user.fullName}
                <span className="badge-blue ml-2">{labelUserRole(user.role)}</span>
              </span>
              <NotificationBell />
              {user.role === 'LEARNER' && (
                <Link href="/wishlist" className="btn-ghost hidden md:inline-flex" data-testid="nav-wishlist">
                  Yêu thích
                </Link>
              )}
              <Link href="/profile" className="btn-ghost hidden md:inline-flex">
                Hồ sơ
              </Link>
              <button type="button" onClick={onLogout} className="btn-secondary !px-3 !py-2 sm:!px-4 sm:!py-2.5">
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              {onAuthPage ? (
                pathname === '/login' ? (
                  <Link href="/register" className="btn-primary !px-3 !py-2 sm:!px-4 sm:!py-2.5">
                    Tạo tài khoản
                  </Link>
                ) : (
                  <Link href="/login" className="btn-secondary !px-3 !py-2 sm:!px-4 sm:!py-2.5">
                    Đăng nhập
                  </Link>
                )
              ) : (
                <>
                  <Link href="/login" className="btn-ghost !px-3 !py-2 sm:!px-4 sm:!py-2.5">
                    Đăng nhập
                  </Link>
                  <Link href="/register" className="btn-primary !px-3 !py-2 sm:!px-4 sm:!py-2.5">
                    Bắt đầu học
                  </Link>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200/70 bg-white/95 lg:hidden">
          <div className="section-shell py-3">
            {user && (
              <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
                <p className="text-xs text-slate-500">{labelUserRole(user.role)}</p>
              </div>
            )}
            <nav className="grid gap-1">
              {mobileNavItems.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  active={pathname === item.href || pathname.startsWith(`${item.href}/`)}
                  onNavigate={() => setMobileOpen(false)}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}

function NavLink({
  href,
  children,
  active,
  onNavigate,
}: {
  href: string;
  children: React.ReactNode;
  active?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'rounded-lg px-3 py-2 text-sm font-medium transition',
        active ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100',
      )}
    >
      {children}
    </Link>
  );
}
