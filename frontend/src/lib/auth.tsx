"use client";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, tokenStore, UNAUTHORIZED_EVENT } from "@/lib/api";

export type Role = "ADMIN" | "MANAGER" | "CASHIER";
export interface AuthUser { userId: number; email: string; fullName: string; roles: Role[] }
interface Ctx {
  user: AuthUser | null; ready: boolean;
  login: (email: string, password: string) => Promise<void>; logout: () => void;
  can: (...roles: Role[]) => boolean;
}
const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);

  useEffect(() => {
    // Restaura la sesión validando el token guardado contra la API.
    if (!tokenStore.get()) { setReady(true); return; }
    apiGet<AuthUser>("/auth/me").then(setUser).catch(() => tokenStore.clear()).finally(() => setReady(true));
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await apiPost<{ accessToken: string; user: AuthUser }>("/auth/login", { email, password });
    tokenStore.set(r.accessToken);
    setUser(r.user);
  }, []);

  const value = useMemo<Ctx>(() => ({
    user, ready, login, logout,
    can: (...roles) => !!user && (user.roles.includes("ADMIN") || roles.some((r) => user.roles.includes(r))),
  }), [user, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth fuera de AuthProvider");
  return c;
}
