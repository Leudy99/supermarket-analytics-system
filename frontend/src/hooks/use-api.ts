"use client";
import { useEffect, useState } from "react";
import { apiGet, Params } from "@/lib/api";

export interface ApiState<T> { data: T | null; loading: boolean; error: string | null; reload: () => void }

/** GET reactivo: vuelve a consultar cuando cambian path o params; cancela la petición anterior. */
export function useApi<T>(path: string, params?: Params, enabled = true): ApiState<T> {
  const [state, setState] = useState<Omit<ApiState<T>, "reload">>({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify([path, params, enabled, tick]);

  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    apiGet<T>(path, params, ctrl.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((e) => { if (e.name !== "AbortError") setState((s) => ({ ...s, loading: false, error: e.message })); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { ...state, reload: () => setTick((t) => t + 1) };
}
