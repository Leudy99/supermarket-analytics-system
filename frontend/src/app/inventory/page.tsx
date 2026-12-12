"use client";
import { FilterBar } from "@/components/filter-bar";
import { ColumnChart, HBarChart, TrendChart } from "@/components/charts";
import { ChartCard, KpiCard, PageHeader } from "@/components/ui-kit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { fmtMoney, fmtNum, MONTHS_SHORT } from "@/lib/format";

interface Overview {
  byCategory: { category: string; ok: number; low: number; value: number }[];
  byBranch: { branch: string; value: number; low: number }[];
  byType: { type: string; direction: "IN" | "OUT"; units: number }[];
  byMonth: { year: number; month: number; in: number; out: number }[];
}
interface Low { product: string; branch: string; category: string; quantity: number; minimum: number; coverage: number }

export default function InventoryPage() {
  const { params } = useFilters();
  const ov = useApi<Overview>("/analytics/inventory-overview", params);
  const low = useApi<Low[]>("/analytics/low-stock", params);
  const d = ov.data;
  const totalValue = d?.byBranch.reduce((a, b) => a + b.value, 0) ?? 0;
  const totalLow = d?.byBranch.reduce((a, b) => a + b.low, 0) ?? 0;
  const totalItems = d?.byCategory.reduce((a, c) => a + c.ok + c.low, 0) ?? 0;
  const trend = (d?.byMonth ?? []).map((m) => ({ label: `${MONTHS_SHORT[m.month - 1]} ${String(m.year).slice(2)}`, in: m.in ?? 0, out: m.out ?? 0 }));

  return (
    <>
      <PageHeader title="Inventario" subtitle="Existencias actuales (calculadas desde los movimientos) y flujo de entradas y salidas del período">
        <FilterBar category />
      </PageHeader>

      <section aria-label="Resumen" className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard label="Valor del inventario" value={fmtMoney(totalValue)} hint="Hoy, a precio de venta" />
        <KpiCard label="Productos bajo mínimo" value={fmtNum(totalLow)} hint={totalItems ? `Hoy · ${((totalLow / totalItems) * 100).toFixed(1)}% de las combinaciones` : "Hoy"} />
        <KpiCard label="Combinaciones producto-sucursal" value={fmtNum(totalItems)} hint="Hoy" />
        <KpiCard label="Sucursales" value={fmtNum(d?.byBranch.length ?? 0)} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard className="lg:row-span-2" title="Estado del stock por categoría" description="Productos en nivel normal vs. bajo el mínimo" loading={ov.loading} error={ov.error} empty={!d?.byCategory.length}>
          <ColumnChart data={d?.byCategory ?? []} xKey="category" stacked horizontal formatter={fmtNum} height={480}
            series={[{ key: "ok", name: "Nivel normal", color: "var(--chart-3)" }, { key: "low", name: "Bajo el mínimo", color: "var(--chart-5)" }]} />
        </ChartCard>
        <ChartCard title="Valor de inventario por sucursal" loading={ov.loading} error={ov.error} empty={!d?.byBranch.length}>
          <HBarChart data={d?.byBranch ?? []} labelKey="branch" valueKey="value" color="var(--chart-1)" />
        </ChartCard>
        <ChartCard title="Movimientos por tipo" description="Unidades en el período" loading={ov.loading} error={ov.error} empty={!d?.byType.length}>
          <HBarChart data={d?.byType ?? []} labelKey="type" valueKey="units" formatter={fmtNum} labelWidth={150} color="var(--chart-4)" />
        </ChartCard>
        <ChartCard className="lg:col-span-2" title="Entradas vs. salidas por mes" description="Unidades" loading={ov.loading} error={ov.error} empty={!trend.length}>
          <TrendChart data={trend} xKey="label" formatter={fmtNum}
            series={[{ key: "in", name: "Entradas", color: "var(--chart-3)" }, { key: "out", name: "Salidas", color: "var(--chart-2)" }]} />
        </ChartCard>
      </div>

      <Card className="mt-4"><CardContent>
        <h2 className="mb-1 text-base font-medium">Prioridad de reposición</h2>
        <p className="mb-2 text-xs text-muted-foreground">Los 10 productos más por debajo de su mínimo (cobertura = existencia ÷ mínimo)</p>
        <Table>
          <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead>Sucursal</TableHead><TableHead className="text-right">Existencia</TableHead><TableHead className="text-right">Mínimo</TableHead><TableHead>Cobertura</TableHead></TableRow></TableHeader>
          <TableBody>
            {low.data?.map((r, i) => (
              <TableRow key={i}>
                <TableCell>{r.product}</TableCell><TableCell className="text-muted-foreground">{r.branch}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNum(r.quantity)}</TableCell><TableCell className="text-right tabular-nums">{fmtNum(r.minimum)}</TableCell>
                <TableCell><Badge variant={r.coverage < 0.5 ? "destructive" : "outline"}>{Math.round(r.coverage * 100)}%</Badge></TableCell>
              </TableRow>))}
            {!low.loading && !low.data?.length && <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">Sin productos bajo el mínimo</TableCell></TableRow>}
          </TableBody>
        </Table>
      </CardContent></Card>
    </>
  );
}
