import { describe, expect, it } from "vitest";
import { BadRequestException } from '@nestjs/common';
import { previousRange, toRange } from './filters.dto';
import { Where } from './sql-where';

describe('toRange', () => {
  it('mes → [primer día, primer día del mes siguiente)', () => {
    expect(toRange({ year: 2026, month: 3 })).toEqual({ from: '2026-03-01T00:00:00-04:00', to: '2026-04-01T00:00:00-04:00' });
  });
  it('diciembre cruza de año', () => {
    expect(toRange({ year: 2026, month: 12 })!.to).toBe('2027-01-01T00:00:00-04:00');
  });
  it('año completo', () => {
    expect(toRange({ year: 2026 })).toEqual({ from: '2026-01-01T00:00:00-04:00', to: '2027-01-01T00:00:00-04:00' });
  });
  it('sin filtros → null', () => expect(toRange({})).toBeNull());
  it('month sin year → 400', () => expect(() => toRange({ month: 3 })).toThrow(BadRequestException));
  it('from sin to → 400', () => expect(() => toRange({ from: '2026-01-01' })).toThrow(BadRequestException));
  it('from >= to → 400', () => expect(() => toRange({ from: '2026-02-01', to: '2026-01-01' })).toThrow(BadRequestException));
});

describe('previousRange', () => {
  it('enero retrocede a diciembre del año anterior', () => {
    expect(previousRange({ year: 2026, month: 1 })).toEqual(toRange({ year: 2025, month: 12 }));
  });
  it('año → año anterior', () => expect(previousRange({ year: 2026 })).toEqual(toRange({ year: 2025 })));
  it('sin período → null', () => expect(previousRange({})).toBeNull());
});

describe('Where', () => {
  it('parametriza y nunca interpola valores', () => {
    const w = new Where().add('a = ?', 5).add('b = ?', "x'; DROP TABLE t;--").add('c = ?', undefined);
    expect(w.sql()).toBe('WHERE a = $1 AND b = $2');
    expect(w.params).toEqual([5, "x'; DROP TABLE t;--"]);
  });
  it('un fragmento con varios ? reutiliza el mismo parámetro', () => {
    expect(new Where().add('(x ILIKE ? OR y ILIKE ?)', '%a%').sql()).toBe('WHERE (x ILIKE $1 OR y ILIKE $1)');
  });
});
