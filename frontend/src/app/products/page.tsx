"use client";
import { useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { FilterSelect } from "@/components/filter-select";
import { HBarChart } from "@/components/charts";
import { ChartCard, nextSort, PageHeader, Pagination, SortHead } from "@/components/ui-kit";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { Paged } from "@/lib/api";
import { useFilters } from "@/lib/filters-context";
import { fmtMoney, fmtMoney2, fmtNum } from "@/lib/format";

interface TopRow { productId: number; product: string; category: string; units: number; revenue: number; salesCount: number }
interface CatalogRow { productId: number; sku: string; name: string; category: string; brand: string | null; unit: string; currentPrice: number; minimumStock: number }

export default function ProductsPage() {
  const { params } = useFilters();
  const [metric, setMetric] = useState("revenue");
  const [topSort, setTopSort] = useState<{ sortBy: string; order: "asc" | "desc" }>({ sortBy: "revenue", order: "desc" });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const top = useApi<TopRow[]>("/analytics/top-products", { ...params, limit: 25, ...topSort });
  const catalog = useApi<Paged<CatalogRow>>("/products", { categoryId: params.categoryId, search, page, pageSize: 15, sortBy: "name", order: "asc" });
  const onSort = (f: string) => setTopSort(nextSort(topSort, f));

  return (
    <>
      <PageHeader title="Productos" subtitle="Rendimiento de ventas por producto y catálogo"><FilterBar category /></PageHeader>
      <div className="grid gap-4 lg:grid-cols-5">
        <ChartCard className="lg:col-span-2" title="Top 10" description={metric === "revenue" ? "Por ingresos" : "Por unidades"} loading={top.loading} error={top.error} empty={!top.data?.length}>
          <div className="mb-2"><FilterSelect label="Medida" value={metric} onChange={(v) => { setMetric(v); setTopSort({ sortBy: v, order: "desc" }); }}
            options={[{ value: "revenue", label: "Ingresos" }, { value: "quantity", label: "Unidades" }]} /></div>
          <HBarChart data={(top.data ?? []).slice(0, 10)} labelKey="product" valueKey={metric === "revenue" ? "revenue" : "units"}
            formatter={metric === "revenue" ? fmtMoney : fmtNum} labelWidth={140} color="var(--chart-2)" />
        </ChartCard>
        <Card className="lg:col-span-3"><CardContent>
          <h2 className="mb-2 text-base font-medium">Ventas por producto</h2>
          <Table>
            <TableHeader><TableRow>
              <SortHead label="Producto" field="name" {...topSort} onSort={onSort} />
              <TableHead>Categoría</TableHead>
              <SortHead label="Unidades" field="quantity" {...topSort} onSort={onSort} className="text-right" />
              <SortHead label="Ingresos" field="revenue" {...topSort} onSort={onSort} className="text-right" />
            </TableRow></TableHeader>
            <TableBody>
              {top.loading && <TableRow><TableCell colSpan={4}><Skeleton className="h-5" /></TableCell></TableRow>}
              {top.data?.map((p) => (
                <TableRow key={p.productId}><TableCell>{p.product}</TableCell><TableCell className="text-muted-foreground">{p.category}</TableCell>
                  <TableCell className="text-right tabular-nums">{fmtNum(p.units)}</TableCell><TableCell className="text-right tabular-nums">{fmtMoney(p.revenue)}</TableCell></TableRow>))}
            </TableBody>
          </Table>
        </CardContent></Card>
      </div>

      <Card className="mt-4"><CardContent>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-medium">Catálogo</h2>
          <Input className="max-w-xs" placeholder="Buscar por nombre o SKU" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Buscar producto" />
        </div>
        <Table>
          <TableHeader><TableRow><TableHead>SKU</TableHead><TableHead>Producto</TableHead><TableHead>Categoría</TableHead><TableHead>Marca</TableHead><TableHead>Unidad</TableHead><TableHead className="text-right">Precio</TableHead><TableHead className="text-right">Mínimo</TableHead></TableRow></TableHeader>
          <TableBody>{catalog.data?.data.map((p) => (
            <TableRow key={p.productId}><TableCell className="font-mono text-xs">{p.sku}</TableCell><TableCell>{p.name}</TableCell><TableCell>{p.category}</TableCell>
              <TableCell className="text-muted-foreground">{p.brand ?? "—"}</TableCell><TableCell>{p.unit}</TableCell>
              <TableCell className="text-right tabular-nums">{fmtMoney2(p.currentPrice)}</TableCell><TableCell className="text-right tabular-nums">{fmtNum(p.minimumStock)}</TableCell></TableRow>))}
          </TableBody>
        </Table>
        {catalog.data && <Pagination page={catalog.data.page} pageSize={catalog.data.pageSize} total={catalog.data.total} onPage={setPage} />}
      </CardContent></Card>
    </>
  );
}
