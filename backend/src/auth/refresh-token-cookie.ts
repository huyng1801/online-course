import { ConfigService } from '@nestjs/config';
import { CookieOptions, Request } from 'express';

import { dateFromDuration } from '../common/utils/duration.util';

export const REFRESH_TOKEN_COOKIE_NAME = 'oc_refresh_token';

function parseBoolean(value?: string): boolean | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return undefined;
}

function isLocalFrontend(config: ConfigService): boolean {
  const frontendUrl = (config.get<string>('FRONTEND_URL') ?? '').trim();
  if (!frontendUrl) return false;
  try {
    const host = new URL(frontendUrl).hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '::1';
  } catch {
    return false;
  }
}

function resolveSecureCookie(config: ConfigService): boolean {
  const explicit = parseBoolean(config.get<string>('AUTH_COOKIE_SECURE'));
  if (explicit !== undefined) {
    return explicit;
  }

  if (isLocalFrontend(config)) {
    return false;
  }

  const env = (
    config.get<string>('app.env')
    ?? process.env.NODE_ENV
    ?? 'development'
  ).toLowerCase();

  return env === 'production';
}

export function buildRefreshTokenCookieOptions(config: ConfigService): CookieOptions {
  const secure = resolveSecureCookie(config);
  const refreshExpiresIn = config.get<string>('auth.refreshExpiresIn') ?? '7d';

  return {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/',
    expires: dateFromDuration(refreshExpiresIn),
  };
}

export function extractCookieValue(cookieHeader: string | undefined, key: string): string | null {
  if (!cookieHeader) return null;

  const target = `${key}=`;
  for (const chunk of cookieHeader.split(';')) {
    const part = chunk.trim();
    if (!part.startsWith(target)) continue;
    const value = part.slice(target.length);
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return null;
}

export function extractRefreshTokenFromRequest(req: Request): string | null {
  return extractCookieValue(req.headers.cookie, REFRESH_TOKEN_COOKIE_NAME);
}
