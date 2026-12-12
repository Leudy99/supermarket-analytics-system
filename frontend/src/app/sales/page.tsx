"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReturnForm } from "@/components/return-form";
import { FilterBar } from "@/components/filter-bar";
import { FilterSelect } from "@/components/filter-select";
import { nextSort, PageHeader, Pagination, SortHead } from "@/components/ui-kit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { Paged } from "@/lib/api";
import { useFilters } from "@/lib/filters-context";
import { fmtDateTime, fmtMoney2, fmtNum } from "@/lib/format";

interface SaleRow { saleId: number; receiptNumber: string; soldAt: string; status: string; branch: string; customer: string | null; units: number; lines: number; paymentMethods: string | null; total: number }
interface SaleDetail extends SaleRow {
  saleId: number;
  cashier: string; subtotal: number; discountTotal: number; taxTotal: number;
  items: { saleDetailId: number; product: string; quantity: number; unitPrice: number; discountAmount: number; lineTotal: number; returnedQuantity: number }[];
  payments: { method: string; amount: number }[];
}

export default function SalesPage() {
  const { params } = useFilters();
  const [sort, setSort] = useState<{ sortBy: string; order: "asc" | "desc" }>({ sortBy: "date", order: "desc" });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const q = { ...params, ...sort, status, page, pageSize: 15 };
  const { data, loading, error, reload } = useApi<Paged<SaleRow>>("/sales", q);
  const detail = useApi<SaleDetail>(`/sales/${selected}`, undefined, selected !== null);
  const [showReturn, setShowReturn] = useState(false);
  const onSort = (f: string) => { setSort(nextSort(sort, f)); setPage(1); };

  return (
    <>
      <PageHeader title="Ventas" subtitle="Consulta por período, sucursal y categoría; clic en una fila para ver el detalle o devolver">
        <div><Button nativeButton={false} render={<Link href="/sales/new" />}><Plus /> Nueva venta</Button></div>
        <div className="flex flex-wrap items-end gap-3">
          <FilterBar category />
          <FilterSelect label="Estado" value={status} onChange={(v) => { setStatus(v); setPage(1); }}
            options={[{ value: "", label: "Todos" }, { value: "COMPLETED", label: "Completadas" }, { value: "CANCELLED", label: "Anuladas" }]} />
        </div>
      </PageHeader>
      <Card><CardContent>
        <Table>
          <TableHeader><TableRow>
            <SortHead label="Fecha" field="date" {...sort} onSort={onSort} />
            <TableHead>Recibo</TableHead><TableHead>Sucursal</TableHead><TableHead>Cliente</TableHead><TableHead>Pago</TableHead>
            <SortHead label="Unidades" field="quantity" {...sort} onSort={onSort} className="text-right" />
            <SortHead label="Total" field="total" {...sort} onSort={onSort} className="text-right" />
          </TableRow></TableHeader>
          <TableBody>
            {loading && Array.from({ length: 6 }, (_, i) => <TableRow key={i}><TableCell colSpan={7}><Skeleton className="h-5" /></TableCell></TableRow>)}
            {!loading && data?.data.map((s) => (
              <TableRow key={s.saleId} className="cursor-pointer" onClick={() => setSelected(s.saleId)}>
                <TableCell className="whitespace-nowrap">{fmtDateTime(s.soldAt)}</TableCell>
                <TableCell className="font-mono text-xs">{s.receiptNumber} {s.status === "CANCELLED" && <Badge variant="destructive">Anulada</Badge>}</TableCell>
                <TableCell>{s.branch}</TableCell>
                <TableCell>{s.customer ?? <span className="text-muted-foreground">Ocasional</span>}</TableCell>
                <TableCell className="text-muted-foreground">{s.paymentMethods ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{fmtNum(s.units)}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{fmtMoney2(s.total)}</TableCell>
              </TableRow>
            ))}
            {!loading && !data?.data.length && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">{error ?? "Sin ventas para los filtros seleccionados"}</TableCell></TableRow>}
          </TableBody>
        </Table>
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />}
      </CardContent></Card>

      <Dialog open={selected !== null} onOpenChange={(o) => { if (!o) { setSelected(null); setShowReturn(false); } }}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Venta {detail.data?.receiptNumber ?? ""}</DialogTitle>
            <DialogDescription>{detail.data && `${detail.data.branch} · ${fmtDateTime(detail.data.soldAt)} · Cajero: ${detail.data.cashier}`}</DialogDescription>
          </DialogHeader>
          {detail.loading || !detail.data ? <Skeleton className="h-40" /> : (
            <div className="flex flex-col gap-3 text-sm">
              <Table>
                <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="text-right">Cant.</TableHead><TableHead className="text-right">Precio</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                <TableBody>{detail.data.items.map((i) => (
                  <TableRow key={i.saleDetailId}>
                    <TableCell>{i.product} {i.returnedQuantity > 0 && <Badge variant="outline">Dev. {fmtNum(i.returnedQuantity)}</Badge>}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtNum(i.quantity)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney2(i.unitPrice)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney2(i.lineTotal)}</TableCell>
                  </TableRow>))}
                </TableBody>
              </Table>
              <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-6 gap-y-1 tabular-nums">
                <dt className="text-muted-foreground">Subtotal</dt><dd className="text-right">{fmtMoney2(detail.data.subtotal)}</dd>
                <dt className="text-muted-foreground">Descuentos</dt><dd className="text-right">−{fmtMoney2(detail.data.discountTotal)}</dd>
                <dt className="text-muted-foreground">Impuestos</dt><dd className="text-right">{fmtMoney2(detail.data.taxTotal)}</dd>
                <dt className="font-medium">Total</dt><dd className="text-right font-semibold">{fmtMoney2(detail.data.total)}</dd>
              </dl>
              {detail.data.status === "COMPLETED" && (showReturn
                ? <ReturnForm saleId={detail.data.saleId} items={detail.data.items} onDone={() => { setShowReturn(false); detail.reload(); reload(); }} />
                : <Button variant="outline" size="sm" className="self-start" onClick={() => setShowReturn(true)}>Registrar devolución</Button>)}
              <p className="text-muted-foreground">Pagos: {detail.data.payments.map((p) => `${p.method} ${fmtMoney2(p.amount)}`).join(" · ") || "—"}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
