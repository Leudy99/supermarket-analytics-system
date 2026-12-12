import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { DatabaseService } from '../../database/database.service';
import { AuthUser, Role } from './auth.types';

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
// Hash real de una contraseña descartable: iguala el tiempo de respuesta cuando el usuario no existe.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

@Injectable()
export class AuthService {
  private readonly fails = new Map<string, { count: number; first: number }>();

  constructor(private readonly db: DatabaseService, private readonly jwt: JwtService) {}

  async login(email: string, password: string) {
    const key = email.toLowerCase();
    this.assertNotLocked(key);
    const u = await this.db.queryOne<{ user_id: number; full_name: string; email: string; password_hash: string; is_active: boolean }>(
      'SELECT user_id, full_name, email, password_hash, is_active FROM users WHERE lower(email) = $1', [key]);
    const ok = await bcrypt.compare(password, u?.password_hash ?? DUMMY_HASH);
    if (!u || !ok || !u.is_active) {
      this.registerFail(key);
      throw new UnauthorizedException('Credenciales inválidas');
    }
    this.fails.delete(key);
    const roles = (await this.db.query<{ name: Role }>(
      'SELECT r.name FROM user_roles ur JOIN roles r ON r.role_id = ur.role_id WHERE ur.user_id = $1', [u.user_id])).map((r) => r.name);
    const user: AuthUser = { userId: u.user_id, email: u.email, fullName: u.full_name, roles };
    const accessToken = await this.jwt.signAsync({ sub: String(u.user_id), email: u.email, name: u.full_name, roles });
    return { accessToken, user };
  }

  private assertNotLocked(key: string) {
    const f = this.fails.get(key);
    if (f && Date.now() - f.first > WINDOW_MS) this.fails.delete(key);
    else if (f && f.count >= MAX_FAILS) throw new HttpException('Demasiados intentos; espera 15 minutos', HttpStatus.TOO_MANY_REQUESTS);
  }
  private registerFail(key: string) {
    const f = this.fails.get(key);
    this.fails.set(key, f ? { count: f.count + 1, first: f.first } : { count: 1, first: Date.now() });
  }
}
