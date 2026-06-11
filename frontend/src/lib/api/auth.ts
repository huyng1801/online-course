import { api } from './client';
import type { AuthResult, AuthTokens, User } from '@/types/api';

export const authApi = {
  register(body: { email: string; password: string; fullName: string }) {
    return api.post<AuthResult>('/auth/register', body);
  },
  login(body: { email: string; password: string }) {
    return api.post<AuthResult>('/auth/login', body);
  },
  refresh() {
    return api.post<{ tokens: AuthTokens }>('/auth/refresh', {});
  },
  logout() {
    return api.post('/auth/logout', {});
  },
  me() {
    return api.get<User>('/auth/profile');
  },
};
