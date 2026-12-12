const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

export type Params = Record<string, string | number | boolean | null | undefined>;

export function buildQuery(params: Params = {}): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function apiGet<T>(path: string, params?: Params, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${BASE}${path}${buildQuery(params)}`, { signal, cache: "no-store" });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const msg = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(msg ?? `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface Paged<T> { data: T[]; total: number; page: number; pageSize: number }
