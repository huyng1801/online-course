/**
 * Wraps every successful controller response in a consistent envelope:
 * { success, message, data, meta }.
 *
 * Controllers may return either plain data, or an object containing
 * `data` plus optional `message` / `meta` to override the defaults.
 */
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../interfaces/api-response.interface';

interface ControllerEnvelope<T> {
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
}

function isEnvelope<T>(value: unknown): value is ControllerEnvelope<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    Object.keys(value as Record<string, unknown>).every((key) =>
      ['data', 'message', 'meta'].includes(key),
    )
  );
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiResponse<T> | T> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<T> | T> {
    const request = context.switchToHttp().getRequest<{ url?: string }>();
    const shouldBypassEnvelope =
      request?.url?.includes('/payments/zalopay/callback') ||
      false;

    return next.handle().pipe(
      map((payload): ApiResponse<T> | T => {
        if (shouldBypassEnvelope) {
          return payload;
        }

        if (isEnvelope<T>(payload)) {
          return {
            success: true,
            message: payload.message ?? 'Yêu cầu đã được xử lý thành công',
            data: payload.data ?? null,
            meta: payload.meta,
          };
        }

        return {
          success: true,
          message: 'Yêu cầu đã được xử lý thành công',
          data: (payload as T) ?? null,
        };
      }),
    );
  }
}

