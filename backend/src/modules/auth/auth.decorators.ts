import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { AuthUser, Role } from './auth.types';

export const IS_PUBLIC = 'isPublic';
export const ROLES_KEY = 'roles';

/** Endpoint sin autenticación (solo login). */
export const Public = () => SetMetadata(IS_PUBLIC, true);
/** Restringe el endpoint/controlador a los roles indicados (ADMIN siempre puede). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
/** Usuario autenticado de la petición. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);
