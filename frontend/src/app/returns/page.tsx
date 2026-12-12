"use client";
import { useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { DonutChart, HBarChart } from "@/components/charts";
import { ChartCard, KpiCard, nextSort, PageHeader, Pagination, SortHead } from "@/components/ui-kit";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { Paged } from "@/lib/api";
import { useFilters } from "@/lib/filters-context";
import { fmtDateTime, fmtMoney, fmtMoney2, fmtNum } from "@/lib/format";

interface ReturnsAnalytics {
  byReason: { reason: string; lines: number; units: number; amount: number }[];
  byProduct: { productId: number; product: string; units: number; amount: number }[];
  byBranch: { branch: string; returns: number; amount: number }[];
  byDisposition: { disposition: string; restockAllowed: boolean; units: number; amount: number }[];
}
interface Summary { current: { returnsAmount: number; returnsCount: number; returnRate: number } }
interface ReturnRow { returnId: number; returnedAt: string; branch: string; receiptNumber: string; refund: number; reasons: string; products: string }

export default function ReturnsPage() {
  const { params } = useFilters();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ sortBy: string; order: "asc" | "desc" }>({ sortBy: "date", order: "desc" });
  const a = useApi<ReturnsAnalytics>("/analytics/returns", params);
  const summary = useApi<Summary>("/analytics/summary", params);
  const list = useApi<Paged<ReturnRow>>("/returns", { ...params, page, pageSize: 10, ...sort });
  const k = summary.data?.current;

  return (
    <>
      <PageHeader title="Devoluciones" subtitle="Por motivo, producto, sucursal y destino del producto devuelto"><FilterBar category /></PageHeader>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <KpiCard label="Monto reembolsado" value={fmtMoney(k?.returnsAmount ?? 0)} />
        <KpiCard label="Devoluciones" value={fmtNum(k?.returnsCount ?? 0)} />
        <KpiCard label="% sobre ingresos" value={`${k?.returnRate ?? 0}%`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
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
      <Card className="mt-4"><CardContent>
        <h2 className="mb-2 text-base font-medium">Detalle</h2>
        <Table>
          <TableHeader><TableRow>
            <SortHead label="Fecha" field="date" {...sort} onSort={(f) => { setSort(nextSort(sort, f)); setPage(1); }} />
            <TableHead>Venta</TableHead><TableHead>Sucursal</TableHead><TableHead>Productos</TableHead><TableHead>Motivo</TableHead>
            <SortHead label="Reembolso" field="refund" {...sort} onSort={(f) => { setSort(nextSort(sort, f)); setPage(1); }} className="text-right" />
          </TableRow></TableHeader>
          <TableBody>
            {list.loading && <TableRow><TableCell colSpan={6}><Skeleton className="h-5" /></TableCell></TableRow>}
            {!list.loading && list.data?.data.map((r) => (
              <TableRow key={r.returnId}>
                <TableCell className="whitespace-nowrap">{fmtDateTime(r.returnedAt)}</TableCell><TableCell className="font-mono text-xs">{r.receiptNumber}</TableCell>
                <TableCell>{r.branch}</TableCell><TableCell className="max-w-56 truncate" title={r.products}>{r.products}</TableCell><TableCell className="text-muted-foreground">{r.reasons}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtMoney2(r.refund)}</TableCell>
              </TableRow>))}
          </TableBody>
        </Table>
        {list.data && <Pagination page={list.data.page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} />}
      </CardContent></Card>
    </>
  );
}
