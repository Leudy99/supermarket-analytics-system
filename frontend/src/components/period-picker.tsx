"use client";
import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { CalendarDaysIcon } from "lucide-react";
import { labelOf, MAX_YEAR, MIN_YEAR, useFilters, YM } from "@/lib/filters-context";
import { MONTHS_SHORT } from "@/lib/format";
import { cn } from "@/lib/utils";

const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);
const idx = (y: number, m: number) => y * 12 + (m - 1);

type Anchor = { kind: "year" | "month"; at: number } | null;

/**
 * Selector de período tipo "range picker": un clic elige un año o un mes;
 * un segundo clic (en otro año/mes o en el mismo) cierra el rango.
 */
export function PeriodPicker({ from, to, onChange, label = "Período", dot }: { from: YM; to: YM; onChange: (from: YM, to: YM) => void; label?: string; dot?: string }) {
  const periodLabel = labelOf(from, to);
  const setFilters = (v: { from: YM; to: YM }) => onChange(v.from, v.to);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor>(null);
  const [hover, setHover] = useState<number | null>(null);

  const a = idx(from.year, from.month), b = idx(to.year, to.month);

  const pickYear = (y: number) => {
    if (anchor?.kind === "year") {
      const [y1, y2] = [Math.min(anchor.at, y), Math.max(anchor.at, y)];
      setFilters({ from: { year: y1, month: 1 }, to: { year: y2, month: 12 } });
      setAnchor(null);
    } else {
      setFilters({ from: { year: y, month: 1 }, to: { year: y, month: 12 } });
      setAnchor({ kind: "year", at: y });
    }
  };
  const pickMonth = (i: number) => {
    if (anchor?.kind === "month") {
      const [i1, i2] = [Math.min(anchor.at, i), Math.max(anchor.at, i)];
      setFilters({ from: { year: Math.floor(i1 / 12), month: (i1 % 12) + 1 }, to: { year: Math.floor(i2 / 12), month: (i2 % 12) + 1 } });
      setAnchor(null);
    } else {
      setFilters({ from: { year: Math.floor(i / 12), month: (i % 12) + 1 }, to: { year: Math.floor(i / 12), month: (i % 12) + 1 } });
      setAnchor({ kind: "month", at: i });
    }
  };

  // rango visible: durante la selección, previsualiza hasta el elemento bajo el cursor
  let lo = a, hi = b;
  if (anchor && hover !== null) {
    const h = anchor.kind === "year" ? [idx(Math.min(anchor.at, hover), 1), idx(Math.max(anchor.at, hover), 12)] : [Math.min(anchor.at, hover), Math.max(anchor.at, hover)];
    [lo, hi] = h;
  }
  const inRange = (i: number) => i >= lo && i <= hi;

  return (
    <div className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
      <span className="flex items-center gap-1.5">{dot && <span className="size-2.5 rounded-full" style={{ background: dot }} aria-hidden />}{label}</span>
      <Popover.Root open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setAnchor(null); setHover(null); } }}>
        <Popover.Trigger className="inline-flex h-8 min-w-52 items-center gap-2 rounded-lg border border-input bg-transparent px-2.5 text-sm font-normal text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
          <CalendarDaysIcon className="size-4 text-muted-foreground" />
          {periodLabel}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={6} align="start" className="z-50">
            <Popover.Popup className="rounded-xl bg-popover p-3 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none">
              <div className="flex flex-wrap gap-3" onMouseLeave={() => setHover(null)}>
                {YEARS.map((y) => {
                  const whole = inRange(idx(y, 1)) && inRange(idx(y, 12));
                  return (
                    <div key={y} className="w-44">
                      <button type="button" onClick={() => pickYear(y)} onMouseEnter={() => anchor?.kind === "year" && setHover(y)}
                        className={cn("mb-1 w-full rounded-md py-1 text-sm font-semibold transition-colors", whole ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                        {y}
                      </button>
                      <div className="grid grid-cols-4 gap-1">
                        {MONTHS_SHORT.map((m, k) => {
                          const i = idx(y, k + 1), on = inRange(i), edge = i === lo || i === hi;
                          return (
                            <button key={m} type="button" onClick={() => pickMonth(i)} onMouseEnter={() => anchor?.kind === "month" && setHover(i)}
                              className={cn("rounded-md py-1.5 text-xs transition-colors", edge && on ? "bg-primary text-primary-foreground" : on ? "bg-primary/15 text-foreground" : "hover:bg-muted")}>
                              {m}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {anchor ? `Elige ${anchor.kind === "year" ? "el año" : "el mes"} final (o el mismo para dejarlo así).` : "Clic en un año o en un mes; un segundo clic define el rango."}
              </p>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

/** Versión conectada a los filtros globales. */
export function GlobalPeriodPicker() {
  const { filters, setFilters } = useFilters();
  return <PeriodPicker from={filters.from} to={filters.to} onChange={(from, to) => setFilters({ from, to })} />;
}
