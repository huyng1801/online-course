/**
 * Centralised error formatter. Produces the same envelope as ResponseInterceptor
 * so frontend clients can always parse responses uniformly.
 */
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

import { ApiResponse } from '../interfaces/api-response.interface';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message, errors } = this.normalize(exception);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `[${request.method} ${request.url}] ${message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: ApiResponse<null> = {
      success: false,
      message,
      data: null,
      errors,
    };

    response.status(status).json(body);
  }

  private normalize(exception: unknown): {
    status: number;
    message: string;
    errors?: unknown;
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();

      if (typeof response === 'string') {
        return { status, message: response };
      }

      const payload = response as Record<string, unknown>;
      const message = (payload.message as string | string[]) ?? exception.message;

      return {
        status,
        message: Array.isArray(message) ? message.join(', ') : message,
        errors: Array.isArray(payload.message) ? payload.message : payload.errors,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.normalizePrismaError(exception);
    }

    if (exception instanceof Error) {
      return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: exception.message };
    }

    return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Lỗi máy chủ nội bộ' };
  }

  private normalizePrismaError(exception: Prisma.PrismaClientKnownRequestError) {
    switch (exception.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          message: 'Tài nguyên đã tồn tại',
          errors: exception.meta,
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Không tìm thấy tài nguyên',
          errors: exception.meta,
        };
      default:
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Truy vấn cơ sở dữ liệu thất bại',
          errors: { code: exception.code, meta: exception.meta },
        };
    }
  }
}

