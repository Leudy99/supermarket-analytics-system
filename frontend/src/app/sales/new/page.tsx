"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { FilterSelect } from "@/components/filter-select";
import { PageHeader } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/hooks/use-api";
import { apiPost, Paged } from "@/lib/api";
import { fmtMoney2 } from "@/lib/format";

interface Product { productId: number; name: string; sku: string; unit: string; currentPrice: number }
interface Config { taxRate: number; paymentMethods: { id: number; name: string }[] }
interface Line { productId: number; quantity: string }

const r2 = (n: number) => Math.round(n * 100) / 100;

export default function NewSalePage() {
  const router = useRouter();
  const branches = useApi<{ branchId: number; name: string }[]>("/branches");
  const products = useApi<Paged<Product>>("/products", { pageSize: 200, sortBy: "name", order: "asc" });
  const customers = useApi<Paged<{ customerId: number; name: string; customerCode: string }>>("/customers", { pageSize: 200 });
  const config = useApi<Config>("/sales/config");

  const [branchId, setBranchId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [methodId, setMethodId] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [pick, setPick] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const byId = useMemo(() => new Map((products.data?.data ?? []).map((p) => [p.productId, p])), [products.data]);
  // Vista previa: la API recalcula precios, impuestos y total; esto solo ayuda a cuadrar el pago.
  const total = useMemo(() => r2(lines.reduce((acc, l) => {
    const p = byId.get(l.productId); const q = Number(l.quantity);
    if (!p || !(q > 0)) return acc;
    const net = r2(q * p.currentPrice);
    return acc + net + r2(net * (config.data?.taxRate ?? 0));
  }, 0)), [lines, byId, config.data]);

  const valid = branchId && (methodId || config.data?.paymentMethods.length === 1) && lines.length > 0 && lines.every((l) => Number(l.quantity) > 0);

  function addLine() {
    if (!pick || lines.some((l) => l.productId === Number(pick))) return;
    setLines([...lines, { productId: Number(pick), quantity: "1" }]);
    setPick("");
  }

  async function submit() {
    setBusy(true); setError(null);
    try {
      const sale = await apiPost<{ saleId: number }>("/sales", {
        branchId: Number(branchId),
        customerId: customerId ? Number(customerId) : undefined,
        items: lines.map((l) => ({ productId: l.productId, quantity: Number(l.quantity) })),
        payments: [{ paymentMethodId: Number(methodId), amount: total }],
      });
      router.push(`/sales?created=${sale.saleId}`);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Nueva venta" subtitle="El servidor valida stock, calcula precios e impuestos y registra todo en una transacción" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <FilterSelect label="Sucursal" value={branchId} onChange={setBranchId} className="w-48 text-foreground"
              options={[{ value: "", label: "Selecciona…" }, ...(branches.data ?? []).map((b) => ({ value: String(b.branchId), label: b.name }))]} />
            <FilterSelect label="Cliente (opcional)" value={customerId} onChange={setCustomerId} className="w-56 text-foreground"
              options={[{ value: "", label: "Venta ocasional" }, ...(customers.data?.data ?? []).map((c) => ({ value: String(c.customerId), label: `${c.name} · ${c.customerCode}` }))]} />
          </div>
          <div className="flex items-end gap-2">
            <FilterSelect label="Producto" value={pick} onChange={setPick} className="w-80 text-foreground"
              options={[{ value: "", label: "Selecciona un producto…" }, ...(products.data?.data ?? []).map((p) => ({ value: String(p.productId), label: `${p.name} · ${fmtMoney2(p.currentPrice)}` }))]} />
            <Button type="button" variant="outline" onClick={addLine} disabled={!pick}><Plus /> Agregar</Button>
          </div>
          <Table>
            <TableHeader><TableRow><TableHead>Producto</TableHead><TableHead className="w-32">Cantidad</TableHead><TableHead className="text-right">Precio</TableHead><TableHead className="text-right">Importe</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
            <TableBody>
              {!lines.length && <TableRow><TableCell colSpan={5} className="py-6 text-center text-muted-foreground">Agrega productos a la venta</TableCell></TableRow>}
              {lines.map((l) => {
                const p = byId.get(l.productId)!;
                return (
                  <TableRow key={l.productId}>
                    <TableCell>{p.name} <span className="text-xs text-muted-foreground">({p.unit})</span></TableCell>
                    <TableCell><Input type="number" min="0.001" step={["UN", "PK"].includes(p.unit) ? 1 : 0.25} value={l.quantity} aria-label={`Cantidad de ${p.name}`}
                      onChange={(e) => setLines(lines.map((x) => (x.productId === l.productId ? { ...x, quantity: e.target.value } : x)))} /></TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney2(p.currentPrice)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmtMoney2(r2(Number(l.quantity || 0) * p.currentPrice))}</TableCell>
                    <TableCell><Button variant="ghost" size="icon-sm" aria-label={`Quitar ${p.name}`} onClick={() => setLines(lines.filter((x) => x.productId !== l.productId))}><Trash2 /></Button></TableCell>
                  </TableRow>);
              })}
            </TableBody>
          </Table>
        </CardContent></Card>

        <Card className="h-fit"><CardContent className="flex flex-col gap-4">
          <h2 className="text-base font-medium">Cobro</h2>
          <FilterSelect label="Método de pago" value={methodId} onChange={setMethodId} className="w-full text-foreground"
            options={[{ value: "", label: "Selecciona…" }, ...(config.data?.paymentMethods ?? []).map((m) => ({ value: String(m.id), label: m.name }))]} />
          <div className="flex items-baseline justify-between"><span className="text-sm text-muted-foreground">Total estimado (con impuesto)</span><span className="text-2xl font-semibold tabular-nums">{fmtMoney2(total)}</span></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button disabled={!valid || !methodId || busy} onClick={submit}>{busy ? "Registrando…" : "Confirmar venta"}</Button>
          <Button variant="ghost" nativeButton={false} render={<Link href="/sales" />}>Cancelar</Button>
        </CardContent></Card>
      </div>
    </>
  );
}
