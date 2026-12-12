"use client";
import { useState } from "react";
import { FilterSelect } from "@/components/filter-select";
import { MonthRow, YearOverYearChart, HBarChart } from "@/components/charts";
import { ChartCard, PageHeader } from "@/components/ui-kit";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { fmtMoney, fmtMoney2, fmtNum, fmtPct, MONTHS } from "@/lib/format";

interface BranchRow { branchId: number; branch: string; revenue: number; salesCount: number; units: number; returnsAmount: number; share: number; averageTicket: number }
const YEARS = [{ value: "2025", label: "2025" }, { value: "2026", label: "2026" }];
const MONTH_OPTS = [{ value: "", label: "Todo el año" }, ...MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))];

function PeriodPicker({ title, year, month, setYear, setMonth }: { title: string; year: string; month: string; setYear: (v: string) => void; setMonth: (v: string) => void }) {
  return (
    <div className="flex items-end gap-2">
      <span className="pb-2 text-sm font-medium">{title}</span>
      <FilterSelect label="Año" value={year} onChange={setYear} options={YEARS} className="w-24 text-foreground" />
      <FilterSelect label="Mes" value={month} onChange={setMonth} options={MONTH_OPTS} className="w-36 text-foreground" />
    </div>
  );
}

export default function ComparePage() {
  const [yA, setYA] = useState("2026"); const [mA, setMA] = useState("");
  const [yB, setYB] = useState("2025"); const [mB, setMB] = useState("");
  const a = useApi<BranchRow[]>("/analytics/branch-comparison", { year: yA, month: mA });
  const b = useApi<BranchRow[]>("/analytics/branch-comparison", { year: yB, month: mB });
  const monthly = useApi<MonthRow[]>("/analytics/sales-by-month");
  const sum = (rows: BranchRow[] | null, f: keyof BranchRow) => (rows ?? []).reduce((acc, r) => acc + Number(r[f]), 0);
  const labelA = `${mA ? MONTHS[Number(mA) - 1] + " " : ""}${yA}`, labelB = `${mB ? MONTHS[Number(mB) - 1] + " " : ""}${yB}`;
  const change = (cur: number, prev: number) => (prev ? ((cur - prev) / prev) * 100 : null);

  return (
    <>
      <PageHeader title="Comparativas" subtitle="Períodos y sucursales lado a lado">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <PeriodPicker title="Período A" year={yA} month={mA} setYear={setYA} setMonth={setMA} />
          <PeriodPicker title="Período B" year={yB} month={mB} setYear={setYB} setMonth={setMB} />
        </div>
      </PageHeader>

      <Card><CardContent>
        <h2 className="mb-2 text-base font-medium">Sucursales: {labelA} vs. {labelB}</h2>
        {a.loading || b.loading ? <Skeleton className="h-32" /> : (
          <Table>
            <TableHeader><TableRow>
              <TableHead>Sucursal</TableHead><TableHead className="text-right">Ingresos A</TableHead><TableHead className="text-right">Ingresos B</TableHead><TableHead className="text-right">Variación</TableHead>
              <TableHead className="text-right">Ventas A</TableHead><TableHead className="text-right">Ticket prom. A</TableHead><TableHead className="text-right">Devoluciones A</TableHead><TableHead className="text-right">Participación A</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(a.data ?? []).map((r) => {
                const other = b.data?.find((x) => x.branchId === r.branchId);
                const v = change(r.revenue, other?.revenue ?? 0);
                return (
                  <TableRow key={r.branchId}>
                    <TableCell className="font-medium">{r.branch}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney(r.revenue)}</TableCell><TableCell className="text-right tabular-nums">{fmtMoney(other?.revenue ?? 0)}</TableCell>
                    <TableCell className={`text-right tabular-nums ${v !== null && v < 0 ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}`}>{fmtPct(v)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNum(r.salesCount)}</TableCell><TableCell className="text-right tabular-nums">{fmtMoney2(r.averageTicket)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney(r.returnsAmount)}</TableCell><TableCell className="text-right tabular-nums">{r.share}%</TableCell>
                  </TableRow>);
              })}
              <TableRow className="font-semibold">
                <TableCell>Total</TableCell><TableCell className="text-right tabular-nums">{fmtMoney(sum(a.data, "revenue"))}</TableCell><TableCell className="text-right tabular-nums">{fmtMoney(sum(b.data, "revenue"))}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtPct(change(sum(a.data, "revenue"), sum(b.data, "revenue")))}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNum(sum(a.data, "salesCount"))}</TableCell><TableCell /><TableCell className="text-right tabular-nums">{fmtMoney(sum(a.data, "returnsAmount"))}</TableCell><TableCell />
              </TableRow>
            </TableBody>
          </Table>
        )}
      </CardContent></Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Ingresos mensuales: 2025 vs. 2026" description="Todas las sucursales" loading={monthly.loading} error={monthly.error} empty={!monthly.data?.length}>
          <YearOverYearChart rows={monthly.data ?? []} years={[2025, 2026]} />
        </ChartCard>
        <ChartCard title={`Ingresos por sucursal · ${labelA}`} loading={a.loading} error={a.error} empty={!a.data?.length}>
          <HBarChart data={a.data ?? []} labelKey="branch" valueKey="revenue" color="var(--chart-3)" />
        </ChartCard>
      </div>
    </>
  );
}
