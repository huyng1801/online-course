'use client';

import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { useAuthStore } from '@/lib/auth/store';

export function Providers({ children }: { children: React.ReactNode }) {
  const refreshMe = useAuthStore((s) => s.refreshMe);
  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);
  return (
    <>
      {children}
      <Toaster position="top-right" />
    </>
  );
}
