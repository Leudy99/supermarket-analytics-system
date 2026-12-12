"use client";
import { useState } from "react";
import { FilterBar } from "@/components/filter-bar";
import { FilterSelect } from "@/components/filter-select";
import { nextSort, PageHeader, Pagination, SortHead } from "@/components/ui-kit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { Paged } from "@/lib/api";
import { useFilters } from "@/lib/filters-context";
import { fmtDateTime, fmtMoney, fmtNum } from "@/lib/format";

interface StockRow { branchId: number; branch: string; productId: number; sku: string; product: string; category: string; unit: string; quantityOnHand: number; minimumStock: number; isLow: boolean; retailValue: number }
interface MoveRow { movementId: number; occurredAt: string; branch: string; product: string; typeCode: string; type: string; direction: "IN" | "OUT"; quantityChange: number; source: string }
interface Branch { branchId: number; name: string }
interface Category { categoryId: number; name: string }

function StockTab() {
  const [branchId, setBranchId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [low, setLow] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ sortBy: string; order: "asc" | "desc" }>({ sortBy: "product", order: "asc" });
  const branches = useApi<Branch[]>("/branches");
  const categories = useApi<Category[]>("/categories");
  const { data, loading, error } = useApi<Paged<StockRow>>("/inventory", { branchId, categoryId, search, lowStockOnly: low || undefined, page, pageSize: 15, ...sort });
  const reset = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };
  const onSort = (f: string) => { setSort(nextSort(sort, f)); setPage(1); };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <FilterSelect label="Sucursal" value={branchId} onChange={reset(setBranchId)} className="w-48 text-foreground"
          options={[{ value: "", label: "Todas" }, ...(branches.data ?? []).map((b) => ({ value: String(b.branchId), label: b.name }))]} />
        <FilterSelect label="Categoría" value={categoryId} onChange={reset(setCategoryId)} className="w-48 text-foreground"
          options={[{ value: "", label: "Todas" }, ...(categories.data ?? []).map((c) => ({ value: String(c.categoryId), label: c.name }))]} />
        <FilterSelect label="Nivel" value={low} onChange={reset(setLow)} options={[{ value: "", label: "Todos" }, { value: "true", label: "Bajo el mínimo" }]} />
        <Input className="max-w-xs" placeholder="Buscar producto o SKU" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Buscar" />
      </div>
      <Card><CardContent>
        <Table>
          <TableHeader><TableRow>
            <SortHead label="Producto" field="product" {...sort} onSort={onSort} />
            <SortHead label="Categoría" field="category" {...sort} onSort={onSort} />
            <SortHead label="Sucursal" field="branch" {...sort} onSort={onSort} />
            <SortHead label="Existencia" field="quantity" {...sort} onSort={onSort} className="text-right" />
            <TableHead className="text-right">Mínimo</TableHead><TableHead className="text-right">Valor a precio venta</TableHead><TableHead>Estado</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {loading && <TableRow><TableCell colSpan={7}><Skeleton className="h-5" /></TableCell></TableRow>}
            {!loading && data?.data.map((r) => (
              <TableRow key={`${r.branchId}-${r.productId}`}>
                <TableCell>{r.product}</TableCell><TableCell className="text-muted-foreground">{r.category}</TableCell><TableCell>{r.branch}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNum(r.quantityOnHand)} {r.unit}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNum(r.minimumStock)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtMoney(r.retailValue)}</TableCell>
                <TableCell>{r.isLow ? <Badge variant="destructive">Bajo mínimo</Badge> : <Badge variant="secondary">OK</Badge>}</TableCell>
              </TableRow>))}
            {!loading && !data?.data.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">{error ?? "Sin resultados"}</TableCell></TableRow>}
          </TableBody>
        </Table>
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
      </CardContent></Card>
    </>
  );
}

function MovementsTab() {
  const { params } = useFilters();
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ sortBy: string; order: "asc" | "desc" }>({ sortBy: "date", order: "desc" });
  const { data, loading } = useApi<Paged<MoveRow>>("/inventory/movements", { ...params, type, page, pageSize: 15, ...sort });
  const onSort = (f: string) => { setSort(nextSort(sort, f)); setPage(1); };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <FilterBar />
        <FilterSelect label="Tipo de operación" value={type} onChange={(v) => { setType(v); setPage(1); }} className="w-56 text-foreground"
          options={[{ value: "", label: "Todas" }, { value: "PURCHASE", label: "Compras" }, { value: "SALE", label: "Ventas" }, { value: "ADJUST_IN", label: "Ajuste positivo" },
            { value: "ADJUST_OUT", label: "Ajuste negativo" }, { value: "TRANSFER_IN", label: "Transferencia entrada" }, { value: "TRANSFER_OUT", label: "Transferencia salida" }, { value: "RETURN_IN", label: "Devolución" }]} />
      </div>
      <Card><CardContent>
        <Table>
          <TableHeader><TableRow>
            <SortHead label="Fecha" field="date" {...sort} onSort={onSort} /><TableHead>Sucursal</TableHead>
            <SortHead label="Producto" field="product" {...sort} onSort={onSort} /><TableHead>Operación</TableHead><TableHead>Origen</TableHead>
            <SortHead label="Cantidad" field="quantity" {...sort} onSort={onSort} className="text-right" />
          </TableRow></TableHeader>
          <TableBody>
            {loading && <TableRow><TableCell colSpan={6}><Skeleton className="h-5" /></TableCell></TableRow>}
            {!loading && data?.data.map((m) => (
              <TableRow key={m.movementId}>
                <TableCell className="whitespace-nowrap">{fmtDateTime(m.occurredAt)}</TableCell><TableCell>{m.branch}</TableCell><TableCell>{m.product}</TableCell>
                <TableCell><Badge variant={m.direction === "IN" ? "secondary" : "outline"}>{m.type}</Badge></TableCell><TableCell className="text-muted-foreground">{m.source}</TableCell>
                <TableCell className={`text-right tabular-nums ${m.quantityChange > 0 ? "text-emerald-600 dark:text-emerald-400" : ""}`}>{m.quantityChange > 0 ? "+" : ""}{fmtNum(m.quantityChange)}</TableCell>
              </TableRow>))}
          </TableBody>
        </Table>
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
      </CardContent></Card>
    </>
  );
}

export default function InventoryPage() {
  const [tab, setTab] = useState("stock");
  return (
    <>
      <PageHeader title="Inventario" subtitle="Existencias calculadas desde el historial de movimientos" />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4"><TabsTrigger value="stock">Existencias</TabsTrigger><TabsTrigger value="movements">Movimientos</TabsTrigger></TabsList>
      </Tabs>
      {tab === "stock" ? <StockTab /> : <MovementsTab />}
    </>
  );
}
