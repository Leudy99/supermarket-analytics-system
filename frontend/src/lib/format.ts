const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? "DOP";
const money = new Intl.NumberFormat("es-DO", { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 });
const money2 = new Intl.NumberFormat("es-DO", { style: "currency", currency: CURRENCY, minimumFractionDigits: 2 });
const num = new Intl.NumberFormat("es-DO", { maximumFractionDigits: 2 });

export const fmtMoney = (n: number) => money.format(n ?? 0);
export const fmtMoney2 = (n: number) => money2.format(n ?? 0);
export const fmtNum = (n: number) => num.format(n ?? 0);
export const fmtPct = (n: number | null | undefined) => {
  if (n === null || n === undefined) return "—";
  const r = Math.round(n * 10) / 10;
  return `${r > 0 ? "+" : ""}${(r === 0 ? 0 : r).toFixed(1)}%`;
};
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-DO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Santo_Domingo" });
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("es-DO", { dateStyle: "medium", timeZone: "America/Santo_Domingo" });

export const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
export const MONTHS_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
export const compactMoney = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Number((n / 1000).toFixed(n < 10000 ? 1 : 0))}k` : String(Math.round(n));
