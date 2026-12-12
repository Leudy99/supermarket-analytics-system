"use client";
import { useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { FilterSelect } from "@/components/filter-select";
import { DonutChart, HBarChart } from "@/components/charts";
import { ChartCard, PageHeader } from "@/components/ui-kit";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { fmtMoney, fmtNum } from "@/lib/format";

interface TopRow { productId: number; product: string; category: string; units: number; revenue: number }
interface CategoryRow { category: string; revenue: number; share: number }

export default function ProductsPage() {
  const { params } = useFilters();
  const [metric, setMetric] = useState("revenue");
  const key = metric === "revenue" ? "revenue" : "units";
  const fmt = metric === "revenue" ? fmtMoney : fmtNum;
  const sortBy = metric === "revenue" ? "revenue" : "quantity";
  const best = useApi<TopRow[]>("/analytics/top-products", { ...params, limit: 10, sortBy, order: "desc" });
  const worst = useApi<TopRow[]>("/analytics/top-products", { ...params, limit: 10, sortBy, order: "asc" });
  const cats = useApi<CategoryRow[]>("/analytics/sales-by-category", params);
  const label = metric === "revenue" ? "ingresos" : "unidades";

  return (
    <>
      <PageHeader title="Productos" subtitle="Qué se vende más, qué rota poco y cómo se reparte por categoría">
        <div className="flex flex-wrap items-end gap-3">
          <FilterBar category />
          <FilterSelect label="Medir por" value={metric} onChange={setMetric} options={[{ value: "revenue", label: "Ingresos" }, { value: "units", label: "Unidades" }]} />
        </div>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Los 10 más vendidos" description={`Por ${label}`} loading={best.loading} error={best.error} empty={!best.data?.length}>
          <HBarChart data={best.data ?? []} labelKey="product" valueKey={key} formatter={fmt} labelWidth={150} color="var(--chart-2)" />
        </ChartCard>
        <ChartCard title="Los 10 de menor venta" description={`Por ${label}: candidatos a revisar precio, exhibición o surtido`} loading={worst.loading} error={worst.error} empty={!worst.data?.length}>
          <HBarChart data={worst.data ?? []} labelKey="product" valueKey={key} formatter={fmt} labelWidth={150} color="var(--chart-5)" />
        </ChartCard>
        <ChartCard className="lg:col-span-2" title="Participación por categoría" description="Sobre los ingresos del período" loading={cats.loading} error={cats.error} empty={!cats.data?.length}>
          <div className="grid items-center gap-4 md:grid-cols-2">
            <DonutChart data={(cats.data ?? []).slice(0, 6)} nameKey="category" valueKey="revenue" />
            <HBarChart data={cats.data ?? []} labelKey="category" valueKey="share" formatter={(n) => `${n}%`} labelWidth={130} color="var(--chart-3)" />
          </div>
        </ChartCard>
      </div>
    </>
  );
}
