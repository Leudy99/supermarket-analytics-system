"use client";
import { FilterSelect } from "@/components/filter-select";
import { useApi } from "@/hooks/use-api";
import { MAX_YEAR, MIN_YEAR, useFilters } from "@/lib/filters-context";
import { MONTHS } from "@/lib/format";

interface Branch { branchId: number; name: string }
interface Category { categoryId: number; name: string }

const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);

/** Período: rango de años (Año → Hasta); si es un solo año, se puede acotar a un mes. */
function PeriodPicker() {
  const { filters, setFilters } = useFilters();
  const { from, to } = filters;
  const single = from.year === to.year;
  const month = single && from.month === to.month ? from.month : null;
  const setYears = (y1: number, y2: number) => setFilters({ from: { year: y1, month: 1 }, to: { year: y2, month: 12 } });

  return (
    <>
      <FilterSelect label="Año" value={String(from.year)} className="w-28 text-foreground"
        options={YEARS.map((y) => ({ value: String(y), label: String(y) }))}
        onChange={(v) => { const y = Number(v); setYears(y, Math.max(y, to.year)); }} />
      <FilterSelect label="Hasta" value={single ? "" : String(to.year)} className="w-36 text-foreground"
        options={[{ value: "", label: "Solo este año" }, ...YEARS.filter((y) => y > from.year).map((y) => ({ value: String(y), label: String(y) }))]}
        onChange={(v) => setYears(from.year, v ? Number(v) : from.year)} />
      <FilterSelect label="Mes" value={month ? String(month) : ""} className="w-40 text-foreground"
        options={[{ value: "", label: single ? "Todo el año" : "Años completos" }, ...(single ? MONTHS.map((m, i) => ({ value: String(i + 1), label: m })) : [])]}
        onChange={(v) => { setFilters(v ? { from: { year: from.year, month: Number(v) }, to: { year: from.year, month: Number(v) } } : { from: { year: from.year, month: 1 }, to: { year: from.year, month: 12 } }); }} />
    </>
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
