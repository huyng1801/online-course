import { type APIRequestContext } from '@playwright/test';

export const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://127.0.0.1:4000/api/v1';

type LoginEnvelope = {
  success: boolean;
  data: {
    user: { id: string; email: string; role: string };
    tokens: { accessToken: string; refreshToken: string; expiresIn?: number };
  };
};

export async function apiLogin(
  request: APIRequestContext,
  email: string,
  password: string,
): Promise<{ accessToken: string; refreshToken: string; userId: string }> {
  const response = await request.post(`${apiBaseUrl}/auth/login`, {
    data: { email, password },
  });
  if (!response.ok()) {
    throw new Error(`Login failed for ${email}: ${response.status()} ${await response.text()}`);
  }
  const body = (await response.json()) as LoginEnvelope;
  return {
    accessToken: body.data.tokens.accessToken,
    refreshToken: body.data.tokens.refreshToken,
    userId: body.data.user.id,
  };
}

export function authHeaders(accessToken: string) {
  return { Authorization: `Bearer ${accessToken}` };
}

export async function apiGetJson<T>(
  request: APIRequestContext,
  path: string,
  accessToken?: string,
): Promise<{ success: boolean; data: T; message?: string }> {
  const response = await request.get(`${apiBaseUrl}${path}`, {
    headers: accessToken ? authHeaders(accessToken) : undefined,
  });
  return response.json() as Promise<{ success: boolean; data: T; message?: string }>;
}

export async function apiPostJson<T>(
  request: APIRequestContext,
  path: string,
  data: unknown,
  accessToken?: string,
): Promise<{ success: boolean; data: T; message?: string }> {
  const response = await request.post(`${apiBaseUrl}${path}`, {
    data,
    headers: accessToken ? authHeaders(accessToken) : undefined,
  });
  return response.json() as Promise<{ success: boolean; data: T; message?: string }>;
}
