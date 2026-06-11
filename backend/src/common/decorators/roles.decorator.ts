import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

/**
 * Restricts a route or controller to the listed roles. Used together with RolesGuard.
 */
export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
