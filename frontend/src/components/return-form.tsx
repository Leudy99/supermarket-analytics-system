"use client";
import { useState } from "react";
import { FilterSelect } from "@/components/filter-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { apiPost } from "@/lib/api";
import { fmtMoney2, fmtNum } from "@/lib/format";

export interface ReturnableItem { saleDetailId: number; product: string; quantity: number; lineTotal: number; returnedQuantity: number }
interface Catalogs {
  reasons: { id: number; name: string }[];
  dispositions: { id: number; name: string; restockAllowed: boolean }[];
}
interface Pay { methods: { id: number; name: string }[] }
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Devolución parcial o total de líneas de una venta; el reembolso es proporcional al precio cobrado. */
export function ReturnForm({ saleId, items, onDone }: { saleId: number; items: ReturnableItem[]; onDone: () => void }) {
  const catalogs = useApi<Catalogs>("/returns/catalogs");
  const config = useApi<{ paymentMethods: { id: number; name: string }[] }>("/sales/config");
  const returnable = items.filter((i) => i.quantity - i.returnedQuantity > 0);
  const [qty, setQty] = useState<Record<number, string>>({});
  const [reason, setReason] = useState("");
  const [disposition, setDisposition] = useState("");
  const [method, setMethod] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!returnable.length) return <p className="text-sm text-muted-foreground">Todas las líneas ya fueron devueltas.</p>;

  const chosen = returnable.filter((i) => Number(qty[i.saleDetailId]) > 0);
  const refund = r2(chosen.reduce((a, i) => a + (i.lineTotal * Number(qty[i.saleDetailId])) / i.quantity, 0));
  const ready = chosen.length > 0 && reason && disposition && method;

  async function submit() {
    setBusy(true); setError(null);
    try {
      await apiPost("/returns", {
        saleId,
        items: chosen.map((i) => ({ saleDetailId: i.saleDetailId, quantity: Number(qty[i.saleDetailId]), reasonId: Number(reason), dispositionId: Number(disposition) })),
        refunds: [{ paymentMethodId: Number(method), amount: refund }],
      });
      onDone();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <h3 className="text-sm font-medium">Registrar devolución</h3>
      <ul className="flex flex-col gap-2">
        {returnable.map((i) => {
          const max = i.quantity - i.returnedQuantity;
          return (
            <li key={i.saleDetailId} className="flex items-center justify-between gap-2 text-sm">
              <span>{i.product} <span className="text-muted-foreground">(máx. {fmtNum(max)})</span></span>
              <Input className="w-24" type="number" min="0" max={max} step="any" placeholder="0" aria-label={`Cantidad a devolver de ${i.product}`}
                value={qty[i.saleDetailId] ?? ""} onChange={(e) => setQty({ ...qty, [i.saleDetailId]: e.target.value })} />
            </li>);
        })}
      </ul>
      <div className="flex flex-wrap gap-3">
        <FilterSelect label="Motivo" value={reason} onChange={setReason} className="w-44 text-foreground" options={[{ value: "", label: "Selecciona…" }, ...(catalogs.data?.reasons ?? []).map((r) => ({ value: String(r.id), label: r.name }))]} />
        <FilterSelect label="Destino" value={disposition} onChange={setDisposition} className="w-52 text-foreground" options={[{ value: "", label: "Selecciona…" }, ...(catalogs.data?.dispositions ?? []).map((d) => ({ value: String(d.id), label: d.name }))]} />
        <FilterSelect label="Reembolso por" value={method} onChange={setMethod} className="w-40 text-foreground" options={[{ value: "", label: "Selecciona…" }, ...(config.data?.paymentMethods ?? []).map((m) => ({ value: String(m.id), label: m.name }))]} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center justify-between">
        <span className="text-sm">Reembolso: <strong className="tabular-nums">{fmtMoney2(refund)}</strong></span>
        <Button size="sm" disabled={!ready || busy} onClick={submit}>{busy ? "Registrando…" : "Confirmar devolución"}</Button>
      </div>
    </div>
  );
}
