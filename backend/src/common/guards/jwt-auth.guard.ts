/**
 * JWT auth guard that respects the `@Public()` decorator.
 * Public routes still attempt optional authentication so the app can tailor
 * responses for the current user when a valid bearer token is present.
 */
import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { lastValueFrom, Observable } from 'rxjs';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      try {
        await this.resolveCanActivate(context);
      } catch {
        return true;
      }
      return true;
    }

    return this.resolveCanActivate(context);
  }

  handleRequest<TUser = unknown>(
    err: unknown,
    user: TUser,
    _info: unknown,
    context: ExecutionContext,
  ): TUser | null {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      if (err || !user) return null;
      return user;
    }

    if (err || !user) {
      throw err ?? new UnauthorizedException();
    }

    return user;
  }

  private async resolveCanActivate(context: ExecutionContext): Promise<boolean> {
    const result = super.canActivate(context);
    if (typeof result === 'boolean') {
      return result;
    }
    if (result instanceof Observable) {
      return lastValueFrom(result);
    }
    return result;
  }
}
