"use client";
import { useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { FilterSelect } from "@/components/filter-select";
import { DonutChart, HBarChart } from "@/components/charts";
import { ChartCard, KpiCard, PageHeader } from "@/components/ui-kit";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { fmtMoney, fmtNum } from "@/lib/format";

interface Customers {
  top: { customerId: number; customerCode: string; name: string; spent: number; visits: number; average: number }[];
  segments: { segment: string; customers: number; spent: number }[];
  split: { registered: boolean; revenue: number; salesCount: number }[];
}

export default function CustomersPage() {
  const { params } = useFilters();
  const [metric, setMetric] = useState("spent");
  const { data, loading, error } = useApi<Customers>("/analytics/customer-summary", { ...params, categoryId: undefined, limit: 10, sortBy: metric, order: "desc" });
  const reg = data?.split.find((s) => s.registered), anon = data?.split.find((s) => !s.registered);
  const total = (reg?.revenue ?? 0) + (anon?.revenue ?? 0);
  const clients = data?.segments.reduce((a, s) => a + s.customers, 0) ?? 0;
  const loyal = data?.segments.filter((s) => s.segment === "5 a 9" || s.segment === "10 o más").reduce((a, s) => a + s.customers, 0) ?? 0;
  const loyalSpent = data?.segments.filter((s) => s.segment === "5 a 9" || s.segment === "10 o más").reduce((a, s) => a + s.spent, 0) ?? 0;
  const spentAll = data?.segments.reduce((a, s) => a + s.spent, 0) ?? 0;
  const split = [{ name: "Registrados", revenue: reg?.revenue ?? 0 }, { name: "Ocasionales", revenue: anon?.revenue ?? 0 }];

  return (
    <>
      <PageHeader title="Clientes" subtitle="Frecuencia de compra, peso de los clientes registrados y mejores clientes">
        <div className="flex flex-wrap items-end gap-3">
          <FilterBar />
          <FilterSelect label="Mejores clientes por" value={metric} onChange={setMetric} className="w-44 text-foreground"
            options={[{ value: "spent", label: "Monto gastado" }, { value: "visits", label: "Nº de compras" }, { value: "average", label: "Ticket promedio" }]} />
        </div>
      </PageHeader>
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard label="Clientes con compras" value={fmtNum(clients)} />
        <KpiCard label="Ingresos de registrados" value={total ? `${((reg?.revenue ?? 0) / total * 100).toFixed(1)}%` : "—"} hint={fmtMoney(reg?.revenue ?? 0)} />
        <KpiCard label="Clientes frecuentes (5+ compras)" value={fmtNum(loyal)} hint={clients ? `${((loyal / clients) * 100).toFixed(0)}% de los clientes` : undefined} />
        <KpiCard label="Ingreso de frecuentes" value={spentAll ? `${((loyalSpent / spentAll) * 100).toFixed(0)}%` : "—"} hint="Del gasto de registrados" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Registrados vs. ocasionales" description="Ingresos por tipo de venta" loading={loading} error={error} empty={!total}>
          <DonutChart data={split} nameKey="name" valueKey="revenue" />
        </ChartCard>
        <ChartCard title="Clientes por frecuencia" description="Número de compras en el período" loading={loading} error={error} empty={!data?.segments.length}>
          <HBarChart data={data?.segments ?? []} labelKey="segment" valueKey="customers" formatter={fmtNum} color="var(--chart-4)" labelWidth={70} />
        </ChartCard>
        <ChartCard title="Gasto por segmento de frecuencia" loading={loading} error={error} empty={!data?.segments.length}>
          <HBarChart data={data?.segments ?? []} labelKey="segment" valueKey="spent" color="var(--chart-2)" labelWidth={70} />
        </ChartCard>
        <ChartCard className="lg:col-span-3" title="Los 10 mejores clientes" description={metric === "spent" ? "Por monto gastado" : metric === "visits" ? "Por número de compras" : "Por ticket promedio"} loading={loading} error={error} empty={!data?.top.length}>
          <HBarChart data={data?.top ?? []} labelKey="name" valueKey={metric === "spent" ? "spent" : metric === "visits" ? "visits" : "average"}
            formatter={metric === "visits" ? fmtNum : fmtMoney} labelWidth={150} color="var(--chart-1)" />
        </ChartCard>
      </div>
    </>
  );
}
