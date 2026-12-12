"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { cn } from "@/lib/utils";

interface Insight { level: "good" | "warn" | "info"; title: string; detail: string; href: string }

const STYLE = {
  good: { icon: CheckCircle2, ring: "text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" },
  warn: { icon: AlertTriangle, ring: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" },
  info: { icon: Info, ring: "text-sky-600 dark:text-sky-400", bar: "bg-sky-500" },
};

/** Lecturas automáticas del período filtrado: qué pasó y dónde conviene mirar. */
export function InsightsPanel() {
  const { params } = useFilters();
  const { data, loading, error } = useApi<Insight[]>("/analytics/insights", params);
  const order = { warn: 0, good: 1, info: 2 };
  const [all, setAll] = useState(false);
  const sorted = [...(data ?? [])].sort((a, b) => order[a.level] - order[b.level]);
  const items = all ? sorted : sorted.slice(0, 6);

  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle>Hallazgos</CardTitle>
        <p className="text-xs text-muted-foreground">Lectura automática de los datos filtrados; las alertas aparecen primero</p>
      </CardHeader>
      <CardContent>
        {loading ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
          : error ? <p role="alert" className="text-sm text-destructive">{error}</p>
          : !items.length ? <p className="text-sm text-muted-foreground">Sin datos suficientes para generar hallazgos.</p>
          : (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((it, i) => {
                const S = STYLE[it.level];
                return (
                  <li key={i} className="relative flex gap-3 overflow-hidden rounded-lg border bg-card p-3 pl-4">
                    <span className={cn("absolute inset-y-0 left-0 w-1", S.bar)} aria-hidden />
                    <S.icon className={cn("mt-0.5 size-5 shrink-0", S.ring)} aria-label={it.level === "warn" ? "Alerta" : it.level === "good" ? "Positivo" : "Información"} />
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="text-sm font-medium leading-snug">{it.title}</p>
                      <p className="text-xs text-muted-foreground">{it.detail}</p>
                      <Link href={it.href} className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-primary hover:underline">Ver detalle <ArrowRight className="size-3" /></Link>
                    </div>
                  </li>);
              })}
            </ul>)}
        {sorted.length > 6 && <Button variant="ghost" size="sm" className="mt-3" onClick={() => setAll(!all)}>{all ? "Ver menos" : `Ver los ${sorted.length} hallazgos`}</Button>}
      </CardContent>
    </Card>
  );
}
