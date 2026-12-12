"use client";
import { createContext, useContext, useMemo, useState, ReactNode } from "react";
import { MONTHS_SHORT } from "@/lib/format";

/** Rango de datos disponible en la base. */
export const MIN_YEAR = 2024;
export const MAX_YEAR = 2026;

/** Mes calendario. El rango es por meses completos, ambos extremos incluidos. */
export interface YM { year: number; month: number }
export interface Filters { from: YM; to: YM; branchId: number | null; categoryId: number | null }
type Params = Record<string, string | number | undefined>;
interface Ctx { filters: Filters; setFilters: (f: Partial<Filters>) => void; params: Params; months: YM[]; periodLabel: string; hasPrevious: boolean }

const idx = (p: YM) => p.year * 12 + (p.month - 1);
const fromIdx = (i: number): YM => ({ year: Math.floor(i / 12), month: (i % 12) + 1 });
const pad = (n: number) => String(n).padStart(2, "0");
const day1 = (p: YM) => `${p.year}-${pad(p.month)}-01`;
const short = (p: YM) => `${MONTHS_SHORT[p.month - 1]} ${p.year}`;

export function monthsBetween(from: YM, to: YM): YM[] {
  const out: YM[] = [];
  for (let i = idx(from); i <= idx(to); i++) out.push(fromIdx(i));
  return out;
}

/** Parámetros from/to (to exclusivo) para un rango de meses. */
export function rangeParams(from: YM, to: YM) {
  return { from: day1(from), to: day1(fromIdx(idx(to) + 1)) };
}

export function labelOf(from: YM, to: YM): string {
  if (idx(from) === idx(to)) return short(from);
  if (from.month === 1 && to.month === 12 && from.year === to.year) return String(from.year);
  if (from.month === 1 && to.month === 12) return `${from.year} – ${to.year}`;
  return `${short(from)} – ${short(to)}`;
}

const FiltersContext = createContext<Ctx | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setAll] = useState<Filters>({ from: { year: MAX_YEAR, month: 1 }, to: { year: MAX_YEAR, month: 12 }, branchId: null, categoryId: null });
  const value = useMemo<Ctx>(() => {
    return {
      filters,
      setFilters: (f) => setAll((prev) => ({ ...prev, ...f })),
      params: { ...rangeParams(filters.from, filters.to), branchId: filters.branchId ?? undefined, categoryId: filters.categoryId ?? undefined },
      months: monthsBetween(filters.from, filters.to),
      periodLabel: labelOf(filters.from, filters.to),
      // el período anterior (misma duración) debe caer dentro del histórico para comparar con sentido
      hasPrevious: idx(filters.from) - (idx(filters.to) - idx(filters.from) + 1) >= idx({ year: MIN_YEAR, month: 1 }),
    };
  }, [filters]);
  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useFilters() {
  const c = useContext(FiltersContext);
  if (!c) throw new Error("useFilters fuera de FiltersProvider");
  return c;
}
