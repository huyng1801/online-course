'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth/store';
import { LoadingState } from '@/components/loading-state';
import type { UserRole } from '@/types/api';

interface AuthGuardProps {
  children: React.ReactNode;
  roles?: UserRole[];
}

export function AuthGuard({ children, roles }: AuthGuardProps) {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const router = useRouter();

  useEffect(() => {
    if (user === null && hydrated) {
      router.replace('/login');
    } else if (user && roles && roles.length > 0 && !roles.includes(user.role)) {
      router.replace('/');
    }
  }, [hydrated, user, roles, router]);

  if (user) {
    if (roles && !roles.includes(user.role)) {
      return (
        <div className="section-shell flex min-h-[60vh] items-center justify-center py-16">
          <p className="text-center text-slate-500">Bạn không có quyền truy cập trang này.</p>
        </div>
      );
    }

    return <>{children}</>;
  }

  if (!hydrated || !user) {
    return (
      <div className="section-shell py-16" data-testid="auth-guard-loading">
        <LoadingState label={hydrated ? 'Đang chuyển tới trang đăng nhập…' : 'Đang kiểm tra phiên đăng nhập…'} />
      </div>
    );
  }

  return <>{children}</>;
}
