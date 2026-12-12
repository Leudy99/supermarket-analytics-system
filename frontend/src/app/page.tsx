"use client";
import { FilterBar } from "@/components/filter-bar";
import { InsightsPanel } from "@/components/insights-panel";
import { ChartCard, KpiCard, PageHeader } from "@/components/ui-kit";
import { DailyChart, DonutChart, HBarChart, MonthRow, RevenueByMonthChart } from "@/components/charts";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { fmtMoney, fmtNum, MONTHS } from "@/lib/format";

interface Kpis { revenue: number; salesCount: number; units: number; averageTicket: number; returnsAmount: number; returnsCount: number; netRevenue: number; returnRate: number }
interface Summary { current: Kpis; previous: Kpis | null; lowStockCount: number; change: Record<string, number | null> | null }
interface BranchRow { branchId: number; branch: string; revenue: number; share: number }
interface CategoryRow { category: string; revenue: number; share: number }
interface PaymentRow { method: string; amount: number; share: number }
interface TopRow { productId: number; product: string; units: number; revenue: number }

export default function DashboardPage() {
  const { filters, params } = useFilters();
  const yearParams = { year: filters.year, branchId: params.branchId, categoryId: params.categoryId };
  const summary = useApi<Summary>("/analytics/summary", params);
  const monthly = useApi<MonthRow[]>("/analytics/sales-by-month", yearParams);
  const daily = useApi<{ day: string; revenue: number }[]>("/analytics/sales-by-day", params, !!filters.month);
  const branches = useApi<BranchRow[]>("/analytics/branch-comparison", params);
  const categories = useApi<CategoryRow[]>("/analytics/sales-by-category", params);
  const payments = useApi<PaymentRow[]>("/analytics/payment-methods", params);
  const top = useApi<TopRow[]>("/analytics/top-products", { ...params, limit: 8 });

  const s = summary.data, c = s?.current, ch = s?.change;
  const period = filters.month ? `${MONTHS[filters.month - 1]} ${filters.year}` : `Año ${filters.year}`;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Indicadores de ${period}`}>
        <FilterBar category />
      </PageHeader>

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {summary.loading || !c ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />) : (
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

      <div className="mt-4"><InsightsPanel /></div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title={`Ingresos por mes · ${filters.year}`} description="Por sucursal" loading={monthly.loading} error={monthly.error} empty={!monthly.data?.length}>
          <RevenueByMonthChart rows={monthly.data ?? []} year={filters.year} />
        </ChartCard>
        <ChartCard title="Métodos de pago" description="Participación sobre el monto cobrado" loading={payments.loading} error={payments.error} empty={!payments.data?.length}>
          <DonutChart data={payments.data ?? []} nameKey="method" valueKey="amount" />
        </ChartCard>

        {filters.month && (
          <ChartCard className="lg:col-span-3" title={`Ingresos por día · ${period}`} loading={daily.loading} error={daily.error} empty={!daily.data?.length}>
            <DailyChart rows={daily.data ?? []} />
          </ChartCard>
        )}

        <ChartCard title="Ingresos por sucursal" loading={branches.loading} error={branches.error} empty={!branches.data?.some((b) => b.revenue > 0)}>
          <HBarChart data={branches.data ?? []} labelKey="branch" valueKey="revenue" color="var(--chart-3)" />
        </ChartCard>
        <ChartCard title="Ventas por categoría" loading={categories.loading} error={categories.error} empty={!categories.data?.length}>
          <HBarChart data={categories.data ?? []} labelKey="category" valueKey="revenue" labelWidth={120} />
        </ChartCard>
        <ChartCard title="Productos más vendidos" description="Por ingresos" loading={top.loading} error={top.error} empty={!top.data?.length}>
          <HBarChart data={top.data ?? []} labelKey="product" valueKey="revenue" color="var(--chart-2)" labelWidth={140} />
        </ChartCard>
      </div>
    </>
  );
}
