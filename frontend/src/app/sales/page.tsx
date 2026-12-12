"use client";
import { useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { ColumnChart, MonthRow, RevenueByMonthChart } from "@/components/charts";
import { FilterSelect } from "@/components/filter-select";
import { ChartCard, KpiCard, nextSort, PageHeader, Pagination, SortHead } from "@/components/ui-kit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { Paged } from "@/lib/api";
import { useFilters } from "@/lib/filters-context";
import { fmtDateTime, fmtMoney, fmtMoney2, fmtNum } from "@/lib/format";

interface SaleRow { saleId: number; receiptNumber: string; soldAt: string; status: string; branch: string; customer: string | null; units: number; lines: number; paymentMethods: string | null; total: number }
interface SaleDetail extends SaleRow {
  saleId: number;
  cashier: string; subtotal: number; discountTotal: number; taxTotal: number;
  items: { saleDetailId: number; product: string; quantity: number; unitPrice: number; discountAmount: number; lineTotal: number; returnedQuantity: number }[];
  payments: { method: string; amount: number }[];
}

export default function SalesPage() {
  const { params, filters } = useFilters();
  const WEEKDAYS = ["", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const summary = useApi<{ current: { revenue: number; salesCount: number; averageTicket: number; units: number } }>("/analytics/summary", params);
  const monthly = useApi<MonthRow[]>("/analytics/sales-by-month", { year: filters.year, branchId: params.branchId, categoryId: params.categoryId });
  const patterns = useApi<{ weekday: { day: number; revenue: number }[]; hour: { hour: number; revenue: number }[] }>("/analytics/sales-patterns", params);
  const k = summary.data?.current;
  const [sort, setSort] = useState<{ sortBy: string; order: "asc" | "desc" }>({ sortBy: "date", order: "desc" });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const q = { ...params, ...sort, status, page, pageSize: 8 };
  const { data, loading, error } = useApi<Paged<SaleRow>>("/sales", q);
  const detail = useApi<SaleDetail>(`/sales/${selected}`, undefined, selected !== null);
  const onSort = (f: string) => { setSort(nextSort(sort, f)); setPage(1); };

  return (
    <>
      <PageHeader title="Ventas" subtitle="Consulta por período, sucursal y categoría; clic en una fila para ver el detalle">
        <div className="flex flex-wrap items-end gap-3">
          <FilterBar category />
          <FilterSelect label="Estado" value={status} onChange={(v) => { setStatus(v); setPage(1); }}
            options={[{ value: "", label: "Todos" }, { value: "COMPLETED", label: "Completadas" }, { value: "CANCELLED", label: "Anuladas" }]} />
        </div>
      </PageHeader>
      <section aria-label="Resumen" className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Ingresos" value={fmtMoney(k?.revenue ?? 0)} />
        <KpiCard label="Ventas" value={fmtNum(k?.salesCount ?? 0)} />
        <KpiCard label="Ticket promedio" value={fmtMoney(k?.averageTicket ?? 0)} />
        <KpiCard label="Unidades" value={fmtNum(k?.units ?? 0)} />
      </section>
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-3" title={`Ingresos por mes · ${filters.year}`} description="Por sucursal" loading={monthly.loading} error={monthly.error} empty={!monthly.data?.length}>
          <RevenueByMonthChart rows={monthly.data ?? []} year={filters.year} />
        </ChartCard>
        <ChartCard className="lg:col-span-1" title="Ventas por día de la semana" loading={patterns.loading} error={patterns.error} empty={!patterns.data?.weekday.length}>
          <ColumnChart data={(patterns.data?.weekday ?? []).map((d) => ({ label: WEEKDAYS[d.day], revenue: d.revenue }))} xKey="label" series={[{ key: "revenue", name: "Ingresos", color: "var(--chart-3)" }]} height={220} />
        </ChartCard>
        <ChartCard className="lg:col-span-2" title="Ventas por hora del día" description="Horas pico para reforzar personal y cajas" loading={patterns.loading} error={patterns.error} empty={!patterns.data?.hour.length}>
          <ColumnChart data={(patterns.data?.hour ?? []).map((d) => ({ label: `${d.hour}h`, revenue: d.revenue }))} xKey="label" series={[{ key: "revenue", name: "Ingresos", color: "var(--chart-2)" }]} height={220} />
        </ChartCard>
      </div>

      <Card><CardContent>
        <h2 className="mb-2 text-base font-medium">Últimas ventas</h2>
        <Table>
          <TableHeader><TableRow>
            <SortHead label="Fecha" field="date" {...sort} onSort={onSort} />
            <TableHead>Recibo</TableHead><TableHead>Sucursal</TableHead><TableHead>Cliente</TableHead><TableHead>Pago</TableHead>
            <SortHead label="Unidades" field="quantity" {...sort} onSort={onSort} className="text-right" />
            <SortHead label="Total" field="total" {...sort} onSort={onSort} className="text-right" />
          </TableRow></TableHeader>
          <TableBody>
            {loading && Array.from({ length: 6 }, (_, i) => <TableRow key={i}><TableCell colSpan={7}><Skeleton className="h-5" /></TableCell></TableRow>)}
            {!loading && data?.data.map((s) => (
              <TableRow key={s.saleId} className="cursor-pointer" onClick={() => setSelected(s.saleId)}>
                <TableCell className="whitespace-nowrap">{fmtDateTime(s.soldAt)}</TableCell>
                <TableCell className="font-mono text-xs">{s.receiptNumber} {s.status === "CANCELLED" && <Badge variant="destructive">Anulada</Badge>}</TableCell>
                <TableCell>{s.branch}</TableCell>
                <TableCell>{s.customer ?? <span className="text-muted-foreground">Ocasional</span>}</TableCell>
                <TableCell className="text-muted-foreground">{s.paymentMethods ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNum(s.units)}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{fmtMoney2(s.total)}</TableCell>
              </TableRow>
            ))}
            {!loading && !data?.data.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">{error ?? "Sin ventas para los filtros seleccionados"}</TableCell></TableRow>}
          </TableBody>
        </Table>
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
      </CardContent></Card>

      <Dialog open={selected !== null} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Venta {detail.data?.receiptNumber ?? ""}</DialogTitle>
            <DialogDescription>{detail.data && `${detail.data.branch} · ${fmtDateTime(detail.data.soldAt)} · Cajero: ${detail.data.cashier}`}</DialogDescription>
          </DialogHeader>
          {detail.loading || !detail.data ? <Skeleton className="h-40" /> : (
            <div className="flex flex-col gap-3 text-sm">
              <Table>
                <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="text-right">Cant.</TableHead><TableHead className="text-right">Precio</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                <TableBody>{detail.data.items.map((i) => (
                  <TableRow key={i.saleDetailId}>
                    <TableCell>{i.product} {i.returnedQuantity > 0 && <Badge variant="outline">Dev. {fmtNum(i.returnedQuantity)}</Badge>}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNum(i.quantity)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney2(i.unitPrice)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney2(i.lineTotal)}</TableCell>
                  </TableRow>))}
                </TableBody>
              </Table>
              <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-6 gap-y-1 tabular-nums">
                <dt className="text-muted-foreground">Subtotal</dt><dd className="text-right">{fmtMoney2(detail.data.subtotal)}</dd>
                <dt className="text-muted-foreground">Descuentos</dt><dd className="text-right">−{fmtMoney2(detail.data.discountTotal)}</dd>
                <dt className="text-muted-foreground">Impuestos</dt><dd className="text-right">{fmtMoney2(detail.data.taxTotal)}</dd>
                <dt className="font-medium">Total</dt><dd className="text-right font-semibold">{fmtMoney2(detail.data.total)}</dd>
              </dl>
              <p className="text-muted-foreground">Pagos: {detail.data.payments.map((p) => `${p.method} ${fmtMoney2(p.amount)}`).join(" · ") || "—"}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
