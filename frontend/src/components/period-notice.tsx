"use client";
import { InfoIcon } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { MONTHS_SHORT } from "@/lib/format";

/** Avisa cuando el último mes del período elegido llega más allá de la última venta registrada. */
export function PeriodNotice() {
  const { filters } = useFilters();
  const range = useApi<{ first: string | null; last: string | null }>("/analytics/data-range");
  const last = range.data?.last;
  if (!last) return null;
  const [y, m, d] = last.split("-").map(Number);
  const lastIdx = y * 12 + m - 1, toIdx = filters.to.year * 12 + filters.to.month - 1;
  const daysInMonth = new Date(y, m, 0).getDate();
  // el período incluye meses posteriores al último dato, o termina en el mes del último dato sin que éste haya acabado
  if (toIdx < lastIdx || (toIdx === lastIdx && d >= daysInMonth)) return null;
  const incomplete = toIdx === lastIdx ? `${MONTHS_SHORT[m - 1]} ${y}` : `${MONTHS_SHORT[filters.to.month - 1]} ${filters.to.year}`;
  return (
    <p role="status" data-period-notice className="mt-3 flex items-start gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
      <InfoIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span>Período incompleto: hay ventas registradas hasta el {d} de {MONTHS_SHORT[m - 1].toLowerCase()} de {y}, así que {incomplete} no está completo. Las comparaciones con períodos completos pueden verse a la baja.</span>
    </p>
  );
}
