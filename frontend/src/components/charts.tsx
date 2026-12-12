"use client";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compactMoney, fmtMoney, fmtNum, MONTHS_SHORT } from "@/lib/format";

export const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const AXIS = { fontSize: 12, fill: "var(--muted-foreground)" };
const TIP = { borderRadius: 8, border: "1px solid var(--border)", background: "var(--popover)", color: "var(--popover-foreground)", fontSize: 12 };

/** Ocupa la altura disponible de la tarjeta (mínimo `min` px) para que no queden huecos. */
function Fill({ min, children }: { min: number; children: React.ReactNode }) {
  return <div className="relative w-full" style={{ minHeight: min }}><div className="absolute inset-0">{children}</div></div>;
}

const legendText = (v: string) => <span style={{ color: "var(--muted-foreground)" }}>{v}</span>;

export interface MonthRow { year: number; month: number; branchId: number; branch: string; revenue: number; salesCount: number; units: number }

/** Pivota filas (mes × sucursal) a [{label, <sucursal>: ingreso}] para los meses indicados. */
export function pivotMonthly(rows: MonthRow[], months: { year: number; month: number }[]) {
  const names = [...new Set(rows.map((r) => r.branch))];
  const multiYear = new Set(months.map((m) => m.year)).size > 1;
  const data = months.map((m) => {
    const row: Record<string, number | string> = { label: multiYear ? `${MONTHS_SHORT[m.month - 1]} ${String(m.year).slice(2)}` : MONTHS_SHORT[m.month - 1] };
    names.forEach((n) => (row[n] = 0));
    rows.filter((r) => r.year === m.year && r.month === m.month).forEach((r) => (row[r.branch] = r.revenue));
    return row;
  });
  return { data, names };
}

export function RevenueByMonthChart({ rows, months }: { rows: MonthRow[]; months: { year: number; month: number }[] }) {
  const { data, names } = pivotMonthly(rows, months);
  const dense = months.length > 12;
  return (
    <Fill min={288}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval={dense ? 1 : 0} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={compactMoney} width={44} />
        <Tooltip contentStyle={TIP} formatter={(v) => fmtMoney(Number(v))} cursor={{ fill: "var(--muted)" }} />
        {names.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={legendText} />}
        {names.map((n, i) => <Bar isAnimationActive={false} key={n} dataKey={n} fill={COLORS[i % COLORS.length]} stackId={dense ? "a" : undefined} radius={dense ? 0 : [3, 3, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer></Fill>
  );
}

export function YearOverYearChart({ rows, years }: { rows: MonthRow[]; years: number[] }) {
  const data = MONTHS_SHORT.map((label, i) => {
    const row: Record<string, number | string> = { label };
    years.forEach((y) => (row[String(y)] = rows.filter((r) => r.year === y && r.month === i + 1).reduce((a, r) => a + r.revenue, 0)));
    return row;
  });
  return (
    <Fill min={288}><ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={compactMoney} width={44} />
        <Tooltip contentStyle={TIP} formatter={(v) => fmtMoney(Number(v))} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={legendText} />
        {years.map((y, i) => <Line isAnimationActive={false} key={y} dataKey={String(y)} stroke={COLORS[i]} strokeWidth={2.5} dot={{ r: 3 }} />)}
      </LineChart>
    </ResponsiveContainer></Fill>
  );
}

export function DailyChart({ rows }: { rows: { day: string; revenue: number }[] }) {
  return (
    <Fill min={240}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows.map((r) => ({ label: r.day.slice(8), revenue: r.revenue }))} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={compactMoney} width={44} />
        <Tooltip contentStyle={TIP} formatter={(v) => fmtMoney(Number(v))} labelFormatter={(l) => `Día ${l}`} cursor={{ fill: "var(--muted)" }} />
        <Bar isAnimationActive={false} dataKey="revenue" name="Ingresos" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ResponsiveContainer></Fill>
  );
}

/** Barras horizontales para rankings (categorías, productos, motivos...). */
export function HBarChart({ data, labelKey, valueKey, formatter = fmtMoney, color = "var(--chart-1)", labelWidth = 130 }: {
  data: object[]; labelKey: string; valueKey: string; formatter?: (n: number) => string; color?: string; labelWidth?: number;
}) {
  return (
    <Fill min={Math.max(160, data.length * 34 + 20)}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16 }}>
        <CartesianGrid horizontal={false} stroke="var(--border)" />
        <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(n) => (formatter === fmtMoney ? compactMoney(n) : fmtNum(n))} />
        <YAxis type="category" dataKey={labelKey} tick={AXIS} tickLine={false} axisLine={false} width={labelWidth} />
        <Tooltip contentStyle={TIP} formatter={(v) => formatter(Number(v))} cursor={{ fill: "var(--muted)" }} />
        <Bar isAnimationActive={false} dataKey={valueKey} fill={color} radius={[0, 3, 3, 0]} barSize={data.length <= 4 ? 32 : 18} />
      </BarChart>
    </ResponsiveContainer></Fill>
  );
}

export function DonutChart({ data, nameKey, valueKey }: { data: object[]; nameKey: string; valueKey: string }) {
  return (
    <Fill min={240}><ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie isAnimationActive={false} data={data} dataKey={valueKey} nameKey={nameKey} innerRadius={55} outerRadius={90} paddingAngle={2} stroke="var(--card)">
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={TIP} formatter={(v) => fmtMoney(Number(v))} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={legendText} />
      </PieChart>
    </ResponsiveContainer></Fill>
  );
}

export interface Series { key: string; name: string; color?: string }

/** Columnas verticales con una o varias series (agrupadas o apiladas). */
export function ColumnChart({ data, xKey, series, stacked, horizontal, formatter = fmtMoney, height = 260 }: {
  data: object[]; xKey: string; series: Series[]; stacked?: boolean; horizontal?: boolean; formatter?: (n: number) => string; height?: number;
}) {
  const tick = (n: number) => (formatter === fmtMoney ? compactMoney(n) : fmtNum(n));
  if (horizontal) {
    return (
      <Fill min={Math.max(height, data.length * 30 + 60)}><ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={tick} />
          <YAxis type="category" dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} width={130} interval={0} />
          <Tooltip contentStyle={TIP} formatter={(v) => formatter(Number(v))} cursor={{ fill: "var(--muted)" }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={legendText} />
          {series.map((s, i) => <Bar key={s.key} isAnimationActive={false} dataKey={s.key} name={s.name} fill={s.color ?? COLORS[i % COLORS.length]} stackId={stacked ? "a" : undefined} barSize={16} />)}
        </BarChart>
      </ResponsiveContainer></Fill>
    );
  }
  return (
    <Fill min={height}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} interval={0} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(n) => (formatter === fmtMoney ? compactMoney(n) : fmtNum(n))} />
        <Tooltip contentStyle={TIP} formatter={(v) => formatter(Number(v))} cursor={{ fill: "var(--muted)" }} />
        {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={legendText} />}
        {series.map((s, i) => (
          <Bar key={s.key} isAnimationActive={false} dataKey={s.key} name={s.name} fill={s.color ?? COLORS[i % COLORS.length]}
            stackId={stacked ? "a" : undefined} radius={stacked ? 0 : [3, 3, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer></Fill>
  );
}

export function TrendChart({ data, xKey, series, formatter = fmtMoney, height = 260 }: {
  data: object[]; xKey: string; series: Series[]; formatter?: (n: number) => string; height?: number;
}) {
  return (
    <Fill min={height}><ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(n) => (formatter === fmtMoney ? compactMoney(n) : fmtNum(n))} />
        <Tooltip contentStyle={TIP} formatter={(v) => formatter(Number(v))} />
        {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} formatter={legendText} />}
        {series.map((s, i) => <Line key={s.key} isAnimationActive={false} dataKey={s.key} name={s.name} stroke={s.color ?? COLORS[i % COLORS.length]} strokeWidth={2.5} dot={{ r: 3 }} />)}
      </LineChart>
    </ResponsiveContainer></Fill>
  );
}
