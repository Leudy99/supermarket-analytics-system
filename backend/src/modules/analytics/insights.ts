/** Reglas que convierten cifras agregadas en hallazgos legibles. Funciones puras (fáciles de probar). */
export type Level = 'good' | 'warn' | 'info';
export interface Insight { level: Level; title: string; detail: string; href: string }

const pct = (n: number) => `${(Math.round(n * 10) / 10).toString().replace('.', ',')} %`;
const money = (n: number) => Math.round(n).toLocaleString('es-DO');
const DAYS = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export interface InsightInput {
  kpis: { revenue: number; returnRate: number; returnsAmount: number };
  revenueChange: number | null;
  branches: { branch: string; revenue: number; share: number; returnsAmount: number }[];
  categories: { category: string; revenue: number; share: number }[];
  payments: { method: string; share: number }[];
  months: { month: number; revenue: number }[]; // solo cuando el período es un año completo
  weekday: { day: number; revenue: number }[];
  returnsByReason: { reason: string; amount: number }[];
  disposition: { restockAllowed: boolean; amount: number }[];
  customerSplit: { registered: boolean; revenue: number }[];
  lowStock: { count: number; worst: { product: string; branch: string; coverage: number }[] };
}

export function buildInsights(i: InsightInput): Insight[] {
  const out: Insight[] = [];

  if (i.revenueChange !== null) {
    const up = i.revenueChange >= 0;
    const stable = Math.abs(i.revenueChange) < 2;
    out.push({
      level: stable ? 'info' : up ? 'good' : 'warn',
      title: stable ? `Ingresos estables (${i.revenueChange > 0 ? '+' : ''}${pct(i.revenueChange)})` : `Ingresos ${up ? 'al alza' : 'a la baja'}: ${i.revenueChange > 0 ? '+' : ''}${pct(i.revenueChange)}`,
      detail: `${money(i.kpis.revenue)} en el período frente al período anterior comparable.`, href: '/compare',
    });
  }

  if (i.lowStock.count > 0) {
    const w = i.lowStock.worst.slice(0, 3).map((x) => `${x.product} (${x.branch})`).join(', ');
    out.push({
      level: 'warn', title: `${i.lowStock.count} productos bajo el stock mínimo`,
      detail: `Los más críticos: ${w}. Valorar reposición o transferencia entre sucursales.`, href: '/inventory',
    });
  }

  const active = i.branches.filter((b) => b.revenue > 0);
  if (active.length > 1) {
    const sorted = [...active].sort((a, b) => b.revenue - a.revenue);
    const top = sorted[0];
    if (top.revenue > 0) out.push({
      level: 'info', title: `${top.branch} concentra ${pct(top.share)} de los ingresos`,
      detail: `Frente a ${sorted[sorted.length - 1].branch}, la más pequeña, con ${pct(sorted[sorted.length - 1].share)}.`, href: '/compare',
    });
    const rates = active.map((b) => ({ ...b, rate: (b.returnsAmount / b.revenue) * 100 }));
    const avg = i.kpis.returnRate;
    const worst = rates.sort((a, b) => b.rate - a.rate)[0];
    if (worst && avg > 0 && worst.rate > avg * 1.3) out.push({
      level: 'warn', title: `${worst.branch} devuelve más de lo normal (${pct(worst.rate)})`,
      detail: `El promedio de la cadena es ${pct(avg)}. Conviene revisar calidad de despacho y rotación.`, href: '/returns',
    });
  }

  if (i.categories.length) {
    const top = i.categories[0];
    const top3 = i.categories.slice(0, 3).reduce((a, c) => a + c.share, 0);
    out.push({
      level: 'info', title: `${top.category} lidera las ventas (${pct(top.share)})`,
      detail: `Las 3 categorías principales suman ${pct(top3)} de los ingresos; la menor es ${i.categories[i.categories.length - 1].category} (${pct(i.categories[i.categories.length - 1].share)}).`, href: '/products',
    });
  }

  if (i.months.length >= 6) {
    const best = [...i.months].sort((a, b) => b.revenue - a.revenue)[0];
    const avg = i.months.reduce((a, m) => a + m.revenue, 0) / i.months.length;
    if (avg > 0 && best.revenue > avg * 1.25) out.push({
      level: 'info', title: `Pico de ventas en ${MONTHS[best.month - 1]}`,
      detail: `${money(best.revenue)}, ${pct((best.revenue / avg - 1) * 100)} sobre el promedio mensual. Planificar compras e inventario con anticipación.`, href: '/',
    });
  }

  if (i.weekday.length) {
    const best = [...i.weekday].sort((a, b) => b.revenue - a.revenue)[0];
    const total = i.weekday.reduce((a, d) => a + d.revenue, 0);
    out.push({
      level: 'info', title: `El ${DAYS[best.day]} es el día más fuerte`,
      detail: `Aporta ${pct((best.revenue / total) * 100)} de los ingresos de la semana: reforzar personal y surtido ese día.`, href: '/sales',
    });
  }

  const regTotal = i.customerSplit.reduce((a, c) => a + c.revenue, 0);
  const reg = i.customerSplit.find((c) => c.registered)?.revenue ?? 0;
  if (regTotal > 0) {
    const share = (reg / regTotal) * 100;
    out.push({
      level: share < 50 ? 'warn' : 'info', title: `${pct(share)} de los ingresos viene de clientes registrados`,
      detail: share < 50 ? 'La mayoría de las ventas son anónimas: se pierde información para fidelizar.' : `El ${pct(100 - share)} restante son ventas ocasionales sin identificar: oportunidad de fidelización.`, href: '/customers',
    });
  }

  if (i.returnsByReason.length) {
    const total = i.returnsByReason.reduce((a, r) => a + r.amount, 0);
    const top = i.returnsByReason[0];
    const lost = i.disposition.filter((d) => !d.restockAllowed).reduce((a, d) => a + d.amount, 0);
    out.push({
      level: i.kpis.returnRate > 5 ? 'warn' : 'info', title: `Devoluciones: ${pct(i.kpis.returnRate)} de los ingresos`,
      detail: `Motivo principal: "${top.reason}" (${pct((top.amount / total) * 100)}). ${pct((lost / total) * 100)} del monto devuelto no vuelve al inventario.`, href: '/returns',
    });
  }

  if (i.payments.length) {
    const top = i.payments[0];
    out.push({ level: 'info', title: `${top.method} es el medio de pago dominante (${pct(top.share)})`, detail: 'Útil para decidir promociones por medio de pago o capacidad de cobro.', href: '/' });
  }
  return out;
}
