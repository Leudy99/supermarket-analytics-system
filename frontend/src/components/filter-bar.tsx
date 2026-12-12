"use client";
import { FilterSelect } from "@/components/filter-select";
import { useApi } from "@/hooks/use-api";
import { PeriodNotice } from "@/components/period-notice";
import { GlobalPeriodPicker } from "@/components/period-picker";
import { useFilters } from "@/lib/filters-context";

interface Branch { branchId: number; name: string }
interface Category { categoryId: number; name: string }

/** Filtros centrales (período, sucursal) + categoría opcional según la pantalla. */
export function FilterBar({ category = false, children }: { category?: boolean; children?: React.ReactNode }) {
  const { filters, setFilters } = useFilters();
  const branches = useApi<Branch[]>("/branches");
  const categories = useApi<Category[]>("/categories");

  return (
    <>
    <div className="flex flex-wrap items-end gap-3" role="search" aria-label="Filtros">
      <GlobalPeriodPicker />
      <FilterSelect label="Sucursal" value={filters.branchId ? String(filters.branchId) : ""} onChange={(v) => setFilters({ branchId: v ? Number(v) : null })}
        options={[{ value: "", label: "Todas" }, ...(branches.data ?? []).map((b) => ({ value: String(b.branchId), label: b.name }))]} className="w-48 text-foreground" />
      {category && (
        <FilterSelect label="Categoría" value={filters.categoryId ? String(filters.categoryId) : ""} onChange={(v) => setFilters({ categoryId: v ? Number(v) : null })}
          options={[{ value: "", label: "Todas" }, ...(categories.data ?? []).map((c) => ({ value: String(c.categoryId), label: c.name }))]} className="w-48 text-foreground" />
      )}
      {children}
    </div>
    <PeriodNotice />
    </>
  );
}
