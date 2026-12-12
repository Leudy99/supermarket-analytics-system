"use client";
import { useMemo, useState } from "react";
import { ColumnChart, MonthRow, TrendChart } from "@/components/charts";
import { PeriodPicker } from "@/components/period-picker";
import { ChartCard, KpiCard, PageHeader } from "@/components/ui-kit";
import { useApi } from "@/hooks/use-api";
import { labelOf, MAX_YEAR, monthsBetween, rangeParams, YM } from "@/lib/filters-context";
import { fmtMoney, fmtNum, MONTHS_SHORT } from "@/lib/format";

interface BranchRow { branchId: number; branch: string; revenue: number; salesCount: number; returnsAmount: number; averageTicket: number }
const A = "var(--chart-1)", B = "var(--chart-2)";
const year = (y: number): [YM, YM] => [{ year: y, month: 1 }, { year: y, month: 12 }];

export default function ComparePage() {
  const [pA, setPA] = useState<[YM, YM]>(year(MAX_YEAR)); const [pB, setPB] = useState<[YM, YM]>(year(MAX_YEAR - 1));
  const a = useApi<BranchRow[]>("/analytics/branch-comparison", rangeParams(...pA));
  const b = useApi<BranchRow[]>("/analytics/branch-comparison", rangeParams(...pB));
  const monthlyA = useApi<MonthRow[]>("/analytics/sales-by-month", rangeParams(...pA));
  const monthlyB = useApi<MonthRow[]>("/analytics/sales-by-month", rangeParams(...pB));
  const labelA = labelOf(...pA), labelB = labelOf(...pB);
  // evolución mensual alineada por posición (mes 1 de cada período, mes 2, …)
  const trend = useMemo(() => {
    const mA = monthsBetween(...pA), mB = monthsBetween(...pB);
    const rev = (rows: MonthRow[] | null, m?: YM) => (m ? (rows ?? []).filter((r) => r.year === m.year && r.month === m.month).reduce((t, r) => t + r.revenue, 0) : null);
    const multi = (ms: YM[]) => new Set(ms.map((m) => m.year)).size > 1;
    return Array.from({ length: Math.max(mA.length, mB.length) }, (_, i) => {
      const ref = mA[i] ?? mB[i], lab = MONTHS_SHORT[ref.month - 1] + (multi(mA) || multi(mB) ? ` ${String(ref.year).slice(2)}` : "");
      return { label: lab, A: rev(monthlyA.data, mA[i]), B: rev(monthlyB.data, mB[i]) };
    });
  }, [pA, pB, monthlyA.data, monthlyB.data]);
  const sum = (rows: BranchRow[] | null, f: "revenue" | "salesCount" | "returnsAmount") => (rows ?? []).reduce((acc, r) => acc + r[f], 0);
  const revA = sum(a.data, "revenue"), revB = sum(b.data, "revenue");
  const change = revB ? ((revA - revB) / revB) * 100 : null;
  const loading = a.loading || b.loading;

  const rows = (f: keyof BranchRow) => (a.data ?? []).map((r) => ({ branch: r.branch, A: r[f], B: b.data?.find((x) => x.branchId === r.branchId)?.[f] ?? 0 }));
  const series = [{ key: "A", name: labelA, color: A }, { key: "B", name: labelB, color: B }];

  return (
    <>
      <PageHeader title="Comparativas" subtitle="Dos períodos lado a lado, por sucursal">
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <PeriodPicker label="Período A" dot={A} from={pA[0]} to={pA[1]} onChange={(f, t) => setPA([f, t])} />
          <PeriodPicker label="Período B" dot={B} from={pB[0]} to={pB[1]} onChange={(f, t) => setPB([f, t])} />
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
        <ChartCard title="Ingresos mensuales" description="Mes a mes, alineado desde el inicio de cada período" loading={monthlyA.loading || monthlyB.loading} error={monthlyA.error ?? monthlyB.error} empty={!trend.length}>
          <TrendChart data={trend} xKey="label" series={series} />
        </ChartCard>
      </div>
    </>
  );
}
