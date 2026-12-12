import { describe, expect, it } from 'vitest';
import { buildInsights, InsightInput } from './insights';

const base: InsightInput = {
  kpis: { revenue: 100000, returnRate: 5, returnsAmount: 5000 },
  revenueChange: 10,
  branches: [
    { branch: 'Centro', revenue: 60000, share: 60, returnsAmount: 2000 },
    { branch: 'Norte', revenue: 40000, share: 40, returnsAmount: 3000 },
  ],
  categories: [{ category: 'Lácteos', revenue: 30000, share: 30 }, { category: 'Snacks', revenue: 5000, share: 5 }],
  payments: [{ method: 'Efectivo', share: 55 }],
  months: [],
  weekday: [{ day: 5, revenue: 500 }, { day: 1, revenue: 100 }],
  returnsByReason: [{ reason: 'Producto vencido', amount: 3000 }],
  disposition: [{ restockAllowed: false, amount: 3000 }],
  customerSplit: [{ registered: true, revenue: 70 }, { registered: false, revenue: 30 }],
  lowStock: { count: 0, worst: [] },
};

describe('buildInsights', () => {
  it('marca alza de ingresos como positiva', () => {
    expect(buildInsights(base)[0]).toMatchObject({ level: 'good' });
  });
  it('variación pequeña es "estable", no alza ni baja', () => {
    expect(buildInsights({ ...base, revenueChange: 0.4 })[0].title).toContain('estables');
  });
  it('advierte de stock bajo con los productos críticos', () => {
    const r = buildInsights({ ...base, lowStock: { count: 3, worst: [{ product: 'Arroz', branch: 'Centro', coverage: 0.2 }] } });
    expect(r.find((x) => x.href === '/inventory')).toMatchObject({ level: 'warn' });
  });
  it('detecta la sucursal con devoluciones sobre el promedio', () => {
    expect(buildInsights(base).some((x) => x.title.includes('Norte devuelve más'))).toBe(true);
  });
  it('no compara sucursales si solo una tiene ventas', () => {
    const r = buildInsights({ ...base, branches: [base.branches[0], { branch: 'Sur', revenue: 0, share: 0, returnsAmount: 0 }] });
    expect(r.some((x) => x.title.includes('concentra'))).toBe(false);
  });
  it('sin datos no inventa hallazgos', () => {
    const r = buildInsights({ ...base, revenueChange: null, branches: [], categories: [], payments: [], weekday: [], returnsByReason: [], customerSplit: [] });
    expect(r).toEqual([]);
  });
});
