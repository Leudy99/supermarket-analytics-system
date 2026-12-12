"use client";
import { useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { HBarChart } from "@/components/charts";
import { ChartCard, KpiCard, nextSort, PageHeader, SortHead } from "@/components/ui-kit";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { fmtDate, fmtMoney, fmtMoney2, fmtNum } from "@/lib/format";

interface Customers {
  top: { customerId: number; customerCode: string; name: string; spent: number; visits: number; average: number; lastPurchase: string }[];
  segments: { segment: string; customers: number; spent: number }[];
  split: { registered: boolean; revenue: number; salesCount: number }[];
}

export default function CustomersPage() {
  const { params } = useFilters();
  const [sort, setSort] = useState<{ sortBy: string; order: "asc" | "desc" }>({ sortBy: "spent", order: "desc" });
  const { data, loading, error } = useApi<Customers>("/analytics/customer-summary", { ...params, categoryId: undefined, limit: 20, ...sort });
  const onSort = (f: string) => setSort(nextSort(sort, f));
  const reg = data?.split.find((s) => s.registered), anon = data?.split.find((s) => !s.registered);
  const totalRev = (reg?.revenue ?? 0) + (anon?.revenue ?? 0);

  return (
    <>
      <PageHeader title="Clientes" subtitle="Frecuencia y monto de compra de clientes registrados"><FilterBar /></PageHeader>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Clientes activos" value={fmtNum(data?.segments.reduce((a, s) => a + s.customers, 0) ?? 0)} />
        <KpiCard label="Ingresos de registrados" value={fmtMoney(reg?.revenue ?? 0)} hint={totalRev ? `${((reg?.revenue ?? 0) / totalRev * 100).toFixed(1)}% del total` : undefined} />
        <KpiCard label="Ventas ocasionales" value={fmtMoney(anon?.revenue ?? 0)} hint={`${fmtNum(anon?.salesCount ?? 0)} ventas sin cliente`} />
        <KpiCard label="Ventas a registrados" value={fmtNum(reg?.salesCount ?? 0)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Clientes por frecuencia" description="Número de compras en el período" loading={loading} error={error} empty={!data?.segments.length}>
          <HBarChart data={data?.segments ?? []} labelKey="segment" valueKey="customers" formatter={fmtNum} color="var(--chart-4)" labelWidth={70} />
        </ChartCard>
        <Card className="lg:col-span-2"><CardContent>
          <h2 className="mb-2 text-base font-medium">Mejores clientes</h2>
          <Table>
            <TableHeader><TableRow>
              <SortHead label="Cliente" field="name" {...sort} onSort={onSort} />
              <SortHead label="Compras" field="visits" {...sort} onSort={onSort} className="text-right" />
              <SortHead label="Monto total" field="spent" {...sort} onSort={onSort} className="text-right" />
              <SortHead label="Ticket prom." field="average" {...sort} onSort={onSort} className="text-right" />
              <TableHead>Última compra</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading && <TableRow><TableCell colSpan={5}><Skeleton className="h-5" /></TableCell></TableRow>}
              {data?.top.map((c) => (
                <TableRow key={c.customerId}>
                  <TableCell>{c.name} <span className="font-mono text-xs text-muted-foreground">{c.customerCode}</span></TableCell>
                  <TableCell className="text-right tabular-nums">{c.visits}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtMoney(c.spent)}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtMoney2(c.average)}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(c.lastPurchase)}</TableCell>
                </TableRow>))}
            </TableBody>
          </Table>
        </CardContent></Card>
      </div>
    </>
  );
}
