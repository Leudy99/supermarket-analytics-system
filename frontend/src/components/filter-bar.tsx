"use client";
import { FilterSelect } from "@/components/filter-select";
import { useApi } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { MAX_YEAR, MIN_YEAR, monthsBetween, useFilters, YM } from "@/lib/filters-context";
import { MONTHS_SHORT } from "@/lib/format";

interface Branch { branchId: number; name: string }
interface Category { categoryId: number; name: string }

const ALL_MONTHS = monthsBetween({ year: MIN_YEAR, month: 1 }, { year: MAX_YEAR, month: 12 });
const MONTH_OPTIONS = ALL_MONTHS.map((m) => ({ value: `${m.year}-${m.month}`, label: `${MONTHS_SHORT[m.month - 1]} ${m.year}` }));
const parse = (v: string): YM => { const [year, month] = v.split("-").map(Number); return { year, month }; };
const key = (p: YM) => p.year * 12 + p.month;
const YEAR_PRESETS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);

/** Período como rango de meses: atajos por año + "Desde / Hasta" libres. */
function PeriodPicker() {
  const { filters, setFilters } = useFilters();
  const { from, to } = filters;
  const set = (f: YM, t: YM) => setFilters({ from: f, to: t });
  const isRange = (f: YM, t: YM) => key(from) === key(f) && key(to) === key(t);
  const presets = [
    ...YEAR_PRESETS.map((y) => ({ label: String(y), from: { year: y, month: 1 }, to: { year: y, month: 12 } })),
    { label: "Todo", from: { year: MIN_YEAR, month: 1 }, to: { year: MAX_YEAR, month: 12 } },
  ];
  return (
    <div className="flex flex-wrap items-end gap-3">
      <FilterSelect label="Desde" value={`${from.year}-${from.month}`} options={MONTH_OPTIONS} className="w-36 text-foreground"
        onChange={(v) => { const f = parse(v); set(f, key(f) > key(to) ? f : to); }} />
      <FilterSelect label="Hasta" value={`${to.year}-${to.month}`} options={MONTH_OPTIONS} className="w-36 text-foreground"
        onChange={(v) => { const t = parse(v); set(key(t) < key(from) ? t : from, t); }} />
      <div className="flex gap-1" role="group" aria-label="Atajos de período">
        {presets.map((p) => (
          <Button key={p.label} type="button" size="sm" variant={isRange(p.from, p.to) ? "default" : "outline"} onClick={() => set(p.from, p.to)}>{p.label}</Button>
        ))}
      </div>
    </div>
  );
}

/** Filtros centrales (período, sucursal) + categoría opcional según la pantalla. */
export function FilterBar({ category = false }: { category?: boolean }) {
  const { filters, setFilters } = useFilters();
  const branches = useApi<Branch[]>("/branches");
  const categories = useApi<Category[]>("/categories");

  return (
    <div className="flex flex-wrap items-end gap-3" role="search" aria-label="Filtros">
      <PeriodPicker />
      <FilterSelect label="Sucursal" value={filters.branchId ? String(filters.branchId) : ""} onChange={(v) => setFilters({ branchId: v ? Number(v) : null })}
        options={[{ value: "", label: "Todas" }, ...(branches.data ?? []).map((b) => ({ value: String(b.branchId), label: b.name }))]} className="w-48 text-foreground" />
      {category && (
        <FilterSelect label="Categoría" value={filters.categoryId ? String(filters.categoryId) : ""} onChange={(v) => setFilters({ categoryId: v ? Number(v) : null })}
          options={[{ value: "", label: "Todas" }, ...(categories.data ?? []).map((c) => ({ value: String(c.categoryId), label: c.name }))]} className="w-48 text-foreground" />
      )}
    </div>
  );
}
