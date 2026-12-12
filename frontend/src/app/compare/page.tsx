"use client";
import { useState } from "react";
import { FilterSelect } from "@/components/filter-select";
import { ColumnChart, MonthRow, YearOverYearChart } from "@/components/charts";
import { ChartCard, KpiCard, PageHeader } from "@/components/ui-kit";
import { useApi } from "@/hooks/use-api";
import { fmtMoney, fmtNum, MONTHS } from "@/lib/format";

interface BranchRow { branchId: number; branch: string; revenue: number; salesCount: number; returnsAmount: number; averageTicket: number }
const YEARS = [{ value: "2024", label: "2024" }, { value: "2025", label: "2025" }, { value: "2026", label: "2026" }];
const MONTH_OPTS = [{ value: "", label: "Todo el año" }, ...MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))];
const A = "var(--chart-1)", B = "var(--chart-2)";

function PeriodPicker({ title, color, year, month, setYear, setMonth }: { title: string; color: string; year: string; month: string; setYear: (v: string) => void; setMonth: (v: string) => void }) {
  return (
    <div className="flex items-end gap-2">
      <span className="flex items-center gap-2 pb-2 text-sm font-medium"><span className="size-3 rounded-full" style={{ background: color }} aria-hidden />{title}</span>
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
  const labelA = `${mA ? MONTHS[Number(mA) - 1] + " " : ""}${yA}`, labelB = `${mB ? MONTHS[Number(mB) - 1] + " " : ""}${yB}`;
  const sum = (rows: BranchRow[] | null, f: "revenue" | "salesCount" | "returnsAmount") => (rows ?? []).reduce((acc, r) => acc + r[f], 0);
  const revA = sum(a.data, "revenue"), revB = sum(b.data, "revenue");
  const change = revB ? ((revA - revB) / revB) * 100 : null;
  const loading = a.loading || b.loading;

  const rows = (f: keyof BranchRow) => (a.data ?? []).map((r) => ({ branch: r.branch, A: r[f], B: b.data?.find((x) => x.branchId === r.branchId)?.[f] ?? 0 }));
  const series = [{ key: "A", name: labelA, color: A }, { key: "B", name: labelB, color: B }];

  return (
    <>
      <PageHeader title="Comparativas" subtitle="Dos períodos lado a lado, por sucursal">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <PeriodPicker title="Período A" color={A} year={yA} month={mA} setYear={setYA} setMonth={setMA} />
          <PeriodPicker title="Período B" color={B} year={yB} month={mB} setYear={setYB} setMonth={setMB} />
        </div>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard label={`Ingresos ${labelA}`} value={fmtMoney(revA)} />
        <KpiCard label={`Ingresos ${labelB}`} value={fmtMoney(revB)} />
        <KpiCard label="Variación A vs. B" value={change === null ? "—" : Math.abs(change) < 0.05 ? "0.0%" : `${change > 0 ? "+" : ""}${change.toFixed(1)}%`} />
        <KpiCard label="Ventas A / B" value={`${fmtNum(sum(a.data, "salesCount"))} / ${fmtNum(sum(b.data, "salesCount"))}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Ingresos por sucursal" loading={loading} error={a.error ?? b.error} empty={!a.data?.length}>
          <ColumnChart data={rows("revenue")} xKey="branch" series={series} />
        </ChartCard>
        <ChartCard title="Ticket promedio por sucursal" loading={loading} error={a.error ?? b.error} empty={!a.data?.length}>
          <ColumnChart data={rows("averageTicket")} xKey="branch" series={series} />
        </ChartCard>
        <ChartCard title="Devoluciones por sucursal" description="Monto reembolsado" loading={loading} error={a.error ?? b.error} empty={!a.data?.length}>
          <ColumnChart data={rows("returnsAmount")} xKey="branch" series={series} />
        </ChartCard>
        <ChartCard title={`Ingresos mensuales: ${yB} vs. ${yA}`} description="Todas las sucursales" loading={monthly.loading} error={monthly.error} empty={!monthly.data?.length}>
          <YearOverYearChart rows={monthly.data ?? []} years={[Number(yA), Number(yB)]} />
        </ChartCard>
      </div>
    </>
  );
}
