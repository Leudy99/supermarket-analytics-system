"use client";
import { FilterSelect } from "@/components/filter-select";
import { useApi } from "@/hooks/use-api";
import { useFilters } from "@/lib/filters-context";
import { MONTHS } from "@/lib/format";

interface Branch { branchId: number; name: string }
interface Category { categoryId: number; name: string }

/** Filtros centrales (año, mes, sucursal) + categoría opcional según la pantalla. */
export function FilterBar({ category = false }: { category?: boolean }) {
  const { filters, setFilters } = useFilters();
  const branches = useApi<Branch[]>("/branches");
  const categories = useApi<Category[]>("/categories");

  return (
    <div className="flex flex-wrap items-end gap-3" role="search" aria-label="Filtros">
      <FilterSelect label="Año" value={String(filters.year)} onChange={(v) => setFilters({ year: Number(v) })}
        options={[{ value: "2026", label: "2026" }, { value: "2025", label: "2025" }, { value: "2024", label: "2024" }]} className="w-28 text-foreground" />
      <FilterSelect label="Mes" value={filters.month ? String(filters.month) : ""} onChange={(v) => setFilters({ month: v ? Number(v) : null })}
        options={[{ value: "", label: "Todo el año" }, ...MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))]} />
      <FilterSelect label="Sucursal" value={filters.branchId ? String(filters.branchId) : ""} onChange={(v) => setFilters({ branchId: v ? Number(v) : null })}
        options={[{ value: "", label: "Todas" }, ...(branches.data ?? []).map((b) => ({ value: String(b.branchId), label: b.name }))]} className="w-48 text-foreground" />
      {category && (
        <FilterSelect label="Categoría" value={filters.categoryId ? String(filters.categoryId) : ""} onChange={(v) => setFilters({ categoryId: v ? Number(v) : null })}
          options={[{ value: "", label: "Todas" }, ...(categories.data ?? []).map((c) => ({ value: String(c.categoryId), label: c.name }))]} className="w-48 text-foreground" />
      )}
    </div>
  );
}
