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

const TOKEN_KEY = "sm_token";
export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY)),
  set: (t: string) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

/** Se dispara ante un 401 para que la sesión se cierre y se redirija a /login. */
export const UNAUTHORIZED_EVENT = "sm:unauthorized";

async function request<T>(method: string, path: string, opts: { params?: Params; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${BASE}${path}${buildQuery(opts.params)}`, {
    method,
    signal: opts.signal,
    cache: "no-store",
    headers: { ...(opts.body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/login")) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    const body = await res.json().catch(() => null);
    const msg = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(msg ?? `Error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const apiGet = <T>(path: string, params?: Params, signal?: AbortSignal) => request<T>("GET", path, { params, signal });
export const apiPost = <T>(path: string, body: unknown) => request<T>("POST", path, { body });

export interface Paged<T> { data: T[]; total: number; page: number; pageSize: number }
