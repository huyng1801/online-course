'use client';

import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios';

import type { ApiEnvelope, AuthTokens } from '@/types/api';

const DEFAULT_API_BASE_URL =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:4000/api/v1`
    : 'http://localhost:4000/api/v1';

function isLoopbackHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1' || hostname === '[::1]';
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function resolveApiBaseUrl(): string {
  const configuredBase =
    process.env.NEXT_PUBLIC_API_BASE_URL
    || process.env.NEXT_PUBLIC_API_URL
    || DEFAULT_API_BASE_URL;

  if (typeof window === 'undefined') {
    return stripTrailingSlash(configuredBase);
  }

  try {
    const parsed = new URL(configuredBase);
    const browserHost = window.location.hostname;

    // Keep local development same-site by aligning localhost/127.0.0.1 automatically.
    if (isLoopbackHost(parsed.hostname) && isLoopbackHost(browserHost) && parsed.hostname !== browserHost) {
      parsed.hostname = browserHost;
      parsed.protocol = window.location.protocol;
    }

    return stripTrailingSlash(parsed.toString());
  } catch {
    return stripTrailingSlash(configuredBase);
  }
}

const API_BASE_URL = resolveApiBaseUrl();

const ACCESS_KEY = 'oc.accessToken';

export const tokenStorage = {
  get(): { accessToken: string | null } {
    if (typeof window === 'undefined') {
      return { accessToken: null };
    }
    return {
      accessToken: localStorage.getItem(ACCESS_KEY),
    };
  },
  set(tokens: AuthTokens) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  },
  clear() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(ACCESS_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

const client: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
  withCredentials: true,
});

client.interceptors.request.use((cfg: InternalAxiosRequestConfig) => {
  const { accessToken } = tokenStorage.get();
  if (accessToken && cfg.headers) {
    cfg.headers.Authorization = `Bearer ${accessToken}`;
  }
  return cfg;
});

let refreshPromise: Promise<AuthTokens | null> | null = null;

async function tryRefresh(): Promise<AuthTokens | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await axios.post<ApiEnvelope<{ tokens: AuthTokens }>>(
        `${API_BASE_URL}/auth/refresh`,
        {},
        {
          headers: { 'Content-Type': 'application/json' },
          withCredentials: true,
        },
      );
      const tokens = res.data.data.tokens;
      tokenStorage.set(tokens);
      return tokens;
    } catch {
      tokenStorage.clear();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

client.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';
    const skipRefresh =
      url.includes('/auth/login')
      || url.includes('/auth/register')
      || url.includes('/auth/refresh');

    if (status === 401 && original && !original._retry && !skipRefresh) {
      original._retry = true;
      const refreshed = await tryRefresh();
      if (refreshed && original.headers) {
        original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
        return client.request(original);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('oc:auth-expired'));
      }
    }
    const data = error.response?.data as { message?: string } | undefined;
    const message = data?.message || error.message || 'Request failed';
    return Promise.reject(new ApiError(message, status ?? 0, error.response?.data));
  },
);

async function unwrap<T>(p: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
  const res = await p;
  return res.data.data;
}

async function unwrapEnvelope<T>(
  p: Promise<{ data: ApiEnvelope<T> }>,
): Promise<{ data: T; meta?: ApiEnvelope<T>['meta'] }> {
  const res = await p;
  return { data: res.data.data, meta: res.data.meta };
}

export const api = {
  get<T>(url: string, config?: AxiosRequestConfig) {
    return unwrap<T>(client.get(url, config));
  },
  getWithMeta<T>(url: string, config?: AxiosRequestConfig) {
    return unwrapEnvelope<T>(client.get(url, config));
  },
  post<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    return unwrap<T>(client.post(url, body, config));
  },
  patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    return unwrap<T>(client.patch(url, body, config));
  },
  put<T>(url: string, body?: unknown, config?: AxiosRequestConfig) {
    return unwrap<T>(client.put(url, body, config));
  },
  delete<T = void>(url: string, config?: AxiosRequestConfig) {
    return unwrap<T>(client.delete(url, config));
  },
  raw: client,
};

export { API_BASE_URL };
