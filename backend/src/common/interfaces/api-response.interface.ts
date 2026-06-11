/**
 * Standard API response envelope used by ResponseInterceptor and HttpExceptionFilter.
 * Mirrors the contract documented in the project README.
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  meta?: Record<string, unknown>;
  errors?: unknown;
}
