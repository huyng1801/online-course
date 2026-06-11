import { UserRole } from '@prisma/client';

/**
 * Shape of the authenticated principal attached to `Request.user`
 * by the JWT strategy. Exposes the bare minimum needed for RBAC.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}
