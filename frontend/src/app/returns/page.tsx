"use client";
import { FilterBar } from "@/components/filter-bar";
import { DonutChart, HBarChart, TrendChart } from "@/components/charts";
import { ChartCard, KpiCard, PageHeader } from "@/components/ui-kit";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { fmtMoney, fmtNum, MONTHS_SHORT } from "@/lib/format";

interface ReturnsAnalytics {
  byReason: { reason: string; amount: number }[];
  byProduct: { product: string; amount: number }[];
  byBranch: { branch: string; amount: number }[];
  byDisposition: { disposition: string; restockAllowed: boolean; amount: number }[];
  byMonth: { year: number; month: number; returns: number; amount: number }[];
}
interface Summary { current: { returnsAmount: number; returnsCount: number; returnRate: number } }

export default function ReturnsPage() {
  const { params } = useFilters();
  const a = useApi<ReturnsAnalytics>("/analytics/returns", params);
  const summary = useApi<Summary>("/analytics/summary", params);
  const k = summary.data?.current;
  const lost = a.data?.byDisposition.filter((d) => !d.restockAllowed).reduce((s, d) => s + d.amount, 0) ?? 0;
  const all = a.data?.byDisposition.reduce((s, d) => s + d.amount, 0) ?? 0;
  const trend = (a.data?.byMonth ?? []).map((m) => ({ label: `${MONTHS_SHORT[m.month - 1]} ${String(m.year).slice(2)}`, amount: m.amount }));

  return (
    <>
      <PageHeader title="Devoluciones" subtitle="Por qué se devuelve, qué se devuelve y dónde ocurre"><FilterBar category /></PageHeader>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Monto reembolsado" value={fmtMoney(k?.returnsAmount ?? 0)} />
        <KpiCard label="Devoluciones" value={fmtNum(k?.returnsCount ?? 0)} />
        <KpiCard label="% sobre ingresos" value={`${k?.returnRate ?? 0}%`} />
        <KpiCard label="No vuelve al inventario" value={all ? `${((lost / all) * 100).toFixed(0)}%` : "—"} hint="Desechado o devuelto al proveedor" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard className="lg:col-span-2" title="Evolución mensual del monto devuelto" loading={a.loading} error={a.error} empty={!trend.length}>
          <TrendChart data={trend} xKey="label" series={[{ key: "amount", name: "Monto devuelto", color: "var(--chart-5)" }]} height={240} />
        </ChartCard>
        <ChartCard title="Por motivo" loading={a.loading} error={a.error} empty={!a.data?.byReason.length}>
          <HBarChart data={a.data?.byReason ?? []} labelKey="reason" valueKey="amount" color="var(--chart-5)" labelWidth={140} />
        </ChartCard>
        <ChartCard title="Destino del producto" description="Solo los reingresables vuelven al inventario" loading={a.loading} error={a.error} empty={!a.data?.byDisposition.length}>
          <DonutChart data={a.data?.byDisposition ?? []} nameKey="disposition" valueKey="amount" />
        </ChartCard>
        <ChartCard title="Productos más devueltos" loading={a.loading} error={a.error} empty={!a.data?.byProduct.length}>
          <HBarChart data={a.data?.byProduct ?? []} labelKey="product" valueKey="amount" color="var(--chart-2)" labelWidth={140} />
        </ChartCard>
        <ChartCard title="Por sucursal" loading={a.loading} error={a.error} empty={!a.data?.byBranch.length}>
          <HBarChart data={a.data?.byBranch ?? []} labelKey="branch" valueKey="amount" color="var(--chart-3)" />
        </ChartCard>
      </div>
    </>
  );
}
