import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC, ROLES_KEY } from './auth.decorators';
import { AuthUser, Role } from './auth.types';

/** Guard global: exige JWT válido y, si se declara @Roles, uno de esos roles (ADMIN pasa siempre). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException('Falta el token de acceso');
    let user: AuthUser;
    try {
      const p = await this.jwt.verifyAsync(token);
      user = { userId: Number(p.sub), email: p.email, fullName: p.name, roles: p.roles };
    } catch {
      throw new UnauthorizedException('Token inválido o vencido');
    }
    req.user = user;

    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, targets);
    if (required?.length && !user.roles.includes('ADMIN') && !required.some((r) => user.roles.includes(r)))
      throw new ForbiddenException('No tienes permiso para esta operación');
    return true;
  }
}
