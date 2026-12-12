"use client";
import { createContext, useContext, useMemo, useState, ReactNode } from "react";

export interface Filters { year: number; month: number | null; branchId: number | null; categoryId: number | null }
interface Ctx { filters: Filters; setFilters: (f: Partial<Filters>) => void; params: Record<string, number | undefined> }

const FiltersContext = createContext<Ctx | null>(null);

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setAll] = useState<Filters>({ year: 2026, month: null, branchId: null, categoryId: null });
  const value = useMemo<Ctx>(() => ({
    filters,
    setFilters: (f) => setAll((prev) => ({ ...prev, ...f })),
    params: { year: filters.year, month: filters.month ?? undefined, branchId: filters.branchId ?? undefined, categoryId: filters.categoryId ?? undefined },
  }), [filters]);
  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useFilters() {
  const c = useContext(FiltersContext);
  if (!c) throw new Error("useFilters fuera de FiltersProvider");
  return c;
}
