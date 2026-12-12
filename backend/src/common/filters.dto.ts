import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { BadRequestException } from '@nestjs/common';
import { APP_TZ_OFFSET } from './constants';
import { DateRange } from './sql-where';

/** Filtros centrales: sucursal + período (mes/año o rango from/to, to exclusivo). */
export class PeriodFilterDto {
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) branchId?: number;
  @ApiPropertyOptional({ example: 2026 }) @IsOptional() @Type(() => Number) @IsInt() @Min(2000) @Max(2100) year?: number;
  @ApiPropertyOptional({ example: 3 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(12) month?: number;
  @ApiPropertyOptional({ example: '2026-01-01', description: 'Inclusivo' }) @IsOptional() @IsDateString() from?: string;
  @ApiPropertyOptional({ example: '2027-01-01', description: 'Exclusivo' }) @IsOptional() @IsDateString() to?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
}

export class PageDto extends PeriodFilterDto {
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number = 1;
  @ApiPropertyOptional({ default: 20 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) pageSize?: number = 20;
  @ApiPropertyOptional({ enum: ['asc', 'desc'] }) @IsOptional() @IsIn(['asc', 'desc']) order?: 'asc' | 'desc' = 'desc';
}

export interface Paged<T> { data: T[]; total: number; page: number; pageSize: number }

const iso = (y: number, m: number) => `${y}-${String(m).padStart(2, '0')}-01T00:00:00${APP_TZ_OFFSET}`;

/** Traduce mes/año o from/to a un rango [from, to). Devuelve null si no hay filtro de fecha. */
export function toRange(f: Pick<PeriodFilterDto, 'year' | 'month' | 'from' | 'to'>): DateRange | null {
  if (f.from || f.to) {
    if (!f.from || !f.to) throw new BadRequestException('from y to deben enviarse juntos');
    if (f.from >= f.to) throw new BadRequestException('from debe ser anterior a to');
    return { from: `${f.from.slice(0, 10)}T00:00:00${APP_TZ_OFFSET}`, to: `${f.to.slice(0, 10)}T00:00:00${APP_TZ_OFFSET}` };
  }
  if (f.month && !f.year) throw new BadRequestException('month requiere year');
  if (f.year && f.month) return { from: iso(f.year, f.month), to: f.month === 12 ? iso(f.year + 1, 1) : iso(f.year, f.month + 1) };
  if (f.year) return { from: iso(f.year, 1), to: iso(f.year + 1, 1) };
  return null;
}

/** Período inmediatamente anterior, de igual naturaleza (mes→mes, año→año, rango→misma duración). */
export function previousRange(f: PeriodFilterDto): DateRange | null {
  if (f.from || f.to) {
    const r = toRange(f)!;
    const a = new Date(r.from).getTime(), b = new Date(r.to).getTime();
    const shift = (t: number) => new Date(t).toISOString();
    return { from: shift(a - (b - a)), to: shift(a) };
  }
  if (f.year && f.month) return toRange(f.month === 1 ? { year: f.year - 1, month: 12 } : { year: f.year, month: f.month - 1 });
  if (f.year) return toRange({ year: f.year - 1 });
  return null;
}

export function paginate(p: PageDto) {
  const page = p.page ?? 1, pageSize = p.pageSize ?? 20;
  return { page, pageSize, limit: pageSize, offset: (page - 1) * pageSize };
}
