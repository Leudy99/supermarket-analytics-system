"use client";
import { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { fmtPct } from "@/lib/format";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}

export function KpiCard({ label, value, change, invertChange, hint }: {
  label: string; value: string; change?: number | null; invertChange?: boolean; hint?: string;
}) {
  const good = change === null || change === undefined ? null : invertChange ? change <= 0 : change >= 0;
  return (
    <Card size="sm" className="h-full">
      <CardContent className="flex flex-col gap-1">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="text-2xl font-semibold tabular-nums">{value}</span>
        {change !== undefined && (
          <span className={cn("text-xs tabular-nums", good === null ? "text-muted-foreground" : good ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
            {fmtPct(change)} <span className="text-muted-foreground">vs. anterior</span>
          </span>
        )}
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </CardContent>
    </Card>
  );
}

export function ChartCard({ title, description, children, loading, error, empty, className }: {
  title: string; description?: string; children: ReactNode; loading?: boolean; error?: string | null; empty?: boolean; className?: string;
}) {
  return (
    <Card className={cn("h-full", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {loading ? <Skeleton className="h-64 w-full" />
          : error ? <p className="py-10 text-center text-sm text-destructive" role="alert">{error}</p>
          : empty ? <p className="py-10 text-center text-sm text-muted-foreground">Sin datos para los filtros seleccionados</p>
          : <div className="flex flex-1 flex-col *:flex-1">{children}</div>}
      </CardContent>
    </Card>
  );
}

export function SortHead({ label, field, sortBy, order, onSort, className }: {
  label: string; field: string; sortBy: string; order: "asc" | "desc"; onSort: (field: string) => void; className?: string;
}) {
  const active = sortBy === field;
  const Icon = !active ? ArrowUpDown : order === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead className={className} aria-sort={active ? (order === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort(field)} className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground")}>
        {label}<Icon className="size-3.5" />
      </button>
    </TableHead>
  );
}

export function Pagination({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between gap-2 pt-3 text-sm text-muted-foreground">
      <span>{total.toLocaleString("es-DO")} registros</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Página anterior"><ChevronLeft /></Button>
        <span className="tabular-nums">{page} / {pages}</span>
        <Button variant="outline" size="icon-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Página siguiente"><ChevronRight /></Button>
      </div>
    </div>
  );
}

/** Estado de ordenamiento reutilizable para tablas. */
export function nextSort(current: { sortBy: string; order: "asc" | "desc" }, field: string): { sortBy: string; order: "asc" | "desc" } {
  return current.sortBy === field ? { sortBy: field, order: current.order === "asc" ? "desc" : "asc" } : { sortBy: field, order: "desc" };
}
