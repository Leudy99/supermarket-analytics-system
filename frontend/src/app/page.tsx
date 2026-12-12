"use client";
import { FilterBar } from "@/components/filter-bar";
import { ChartCard, KpiCard, PageHeader } from "@/components/ui-kit";
import { DailyChart, DonutChart, HBarChart, MonthRow, RevenueByMonthChart } from "@/components/charts";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { fmtMoney, fmtNum } from "@/lib/format";

interface Kpis { revenue: number; salesCount: number; units: number; averageTicket: number; returnsAmount: number; returnsCount: number; netRevenue: number; returnRate: number }
interface Summary { current: Kpis; previous: Kpis | null; lowStockCount: number; change: Record<string, number | null> | null }
interface BranchRow { branchId: number; branch: string; revenue: number; share: number }
interface CategoryRow { category: string; revenue: number; share: number }
interface PaymentRow { method: string; amount: number; share: number }
interface TopRow { productId: number; product: string; units: number; revenue: number }

export default function DashboardPage() {
  const { params, months, periodLabel, hasPrevious } = useFilters();
  const summary = useApi<Summary>("/analytics/summary", params);
  const monthly = useApi<MonthRow[]>("/analytics/sales-by-month", params);
  const daily = useApi<{ day: string; revenue: number }[]>("/analytics/sales-by-day", params, months.length <= 2);
  const branches = useApi<BranchRow[]>("/analytics/branch-comparison", params);
  const categories = useApi<CategoryRow[]>("/analytics/sales-by-category", params);
  const payments = useApi<PaymentRow[]>("/analytics/payment-methods", params);
  const top = useApi<TopRow[]>("/analytics/top-products", { ...params, limit: 6 });

  const s = summary.data, c = s?.current, ch = hasPrevious ? s?.change : undefined;
  const period = periodLabel;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Indicadores de ${period}`}>
        <FilterBar category />
      </PageHeader>

      <section aria-label="Indicadores" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {summary.loading || !c ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-28" />) : (
          <>
            <KpiCard label="Ingresos" value={fmtMoney(c.revenue)} change={ch?.revenue} />
            <KpiCard label="Ventas" value={fmtNum(c.salesCount)} change={ch?.salesCount} />
            <KpiCard label="Ticket promedio" value={fmtMoney(c.averageTicket)} change={ch?.averageTicket} />
            <KpiCard label="Unidades vendidas" value={fmtNum(c.units)} change={ch?.units} />
            <KpiCard label="Devoluciones" value={fmtMoney(c.returnsAmount)} change={ch?.returnsAmount} invertChange hint={`${c.returnRate}% de los ingresos`} />
            <KpiCard label="Productos bajo mínimo" value={fmtNum(s!.lowStockCount)} hint="Existencias actuales" />
          </>
        )}
      </section>
      {summary.error && <p role="alert" className="mt-3 text-sm text-destructive">{summary.error}</p>}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title={`Ingresos por mes · ${period}`} description="Por sucursal" loading={monthly.loading} error={monthly.error} empty={!monthly.data?.length}>
          <RevenueByMonthChart rows={monthly.data ?? []} months={months} />
        </ChartCard>
        <ChartCard title="Métodos de pago" description="Participación sobre el monto cobrado" loading={payments.loading} error={payments.error} empty={!payments.data?.length}>
          <DonutChart data={payments.data ?? []} nameKey="method" valueKey="amount" />
        </ChartCard>

        {months.length <= 2 && (
          <ChartCard className="lg:col-span-3" title={`Ingresos por día · ${period}`} loading={daily.loading} error={daily.error} empty={!daily.data?.length}>
            <DailyChart rows={daily.data ?? []} />
          </ChartCard>
        )}

        <ChartCard title="Ingresos por sucursal" loading={branches.loading} error={branches.error} empty={!branches.data?.some((b) => b.revenue > 0)}>
          <HBarChart data={branches.data ?? []} labelKey="branch" valueKey="revenue" color="var(--chart-3)" />
        </ChartCard>
        <ChartCard title="Principales categorías" loading={categories.loading} error={categories.error} empty={!categories.data?.length}>
          <HBarChart data={(categories.data ?? []).slice(0, 6)} labelKey="category" valueKey="revenue" labelWidth={120} />
        </ChartCard>
        <ChartCard title="Productos más vendidos" description="Por ingresos" loading={top.loading} error={top.error} empty={!top.data?.length}>
          <HBarChart data={top.data ?? []} labelKey="product" valueKey="revenue" color="var(--chart-2)" labelWidth={140} />
        </ChartCard>
      </div>
    </>
  );
}
