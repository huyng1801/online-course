import { AuthGuard } from '@nestjs/passport';

/**
 * Guard for refresh-token endpoints. Validates a refresh JWT against the
 * refresh secret and exposes the decoded payload via `Request.user`.
 */
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
