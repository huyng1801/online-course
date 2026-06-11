'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

import { authApi } from '@/lib/api/auth';
import { tokenStorage } from '@/lib/api/client';
import type { AuthTokens, User } from '@/types/api';

interface AuthState {
  user: User | null;
  hydrated: boolean;
  setSession: (user: User, tokens: AuthTokens) => void;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      hydrated: false,
      setSession: (user, tokens) => {
        tokenStorage.set(tokens);
        set({ user, hydrated: true });
      },
      setUser: (user) => set({ user }),
      logout: async () => {
        try {
          await authApi.logout();
        } finally {
          tokenStorage.clear();
          set({ user: null, hydrated: true });
        }
      },
      refreshMe: async () => {
        try {
          const me = await authApi.me();
          set({ user: me, hydrated: true });
        } catch {
          set({ user: null, hydrated: true });
        }
      },
    }),
    {
      name: 'oc.auth',
      storage: createJSONStorage(() => (typeof window === 'undefined' ? undefined as never : localStorage)),
      partialize: (s) => ({ user: s.user }),
      onRehydrateStorage: () => (state) => {
        useAuthStore.setState({ hydrated: true });
      },
    },
  ),
);

if (typeof window !== 'undefined') {
  window.addEventListener('oc:auth-expired', () => {
    useAuthStore.setState({ user: null });
    tokenStorage.clear();
  });
}
