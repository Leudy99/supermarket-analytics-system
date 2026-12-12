"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BarChart3, Boxes, GitCompareArrows, LayoutDashboard, Receipt, RotateCcw, ShoppingBasket, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth, Role } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { LogOut } from "lucide-react";

const NAV: { href: string; label: string; icon: typeof Receipt; roles?: Role[] }[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["MANAGER"] },
  { href: "/sales", label: "Ventas", icon: Receipt },
  { href: "/products", label: "Productos", icon: ShoppingBasket, roles: ["MANAGER"] },
  { href: "/inventory", label: "Inventario", icon: Boxes },
  { href: "/customers", label: "Clientes", icon: Users, roles: ["MANAGER"] },
  { href: "/returns", label: "Devoluciones", icon: RotateCcw, roles: ["MANAGER"] },
  { href: "/compare", label: "Comparativas", icon: GitCompareArrows, roles: ["MANAGER"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, logout, can } = useAuth();
  const isLogin = pathname === "/login";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  useEffect(() => { if (ready && !user && !isLogin) router.replace("/login"); }, [ready, user, isLogin, router]);
  // El cajero no tiene Dashboard: su pantalla inicial es Ventas
  useEffect(() => { if (user && NAV.some((n) => isActive(n.href) && n.roles && !can(...n.roles))) router.replace("/sales"); }, [user, pathname, can, router]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLogin) return <>{children}</>;
  const route = NAV.find((n) => isActive(n.href));
  const allowed = !route?.roles || can(...route.roles);
  if (ready && user && !allowed) return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Redirigiendo…</div>;
  if (!ready || !user) return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Cargando…</div>;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b bg-sidebar md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center gap-2 px-4 py-3 md:py-5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><BarChart3 className="size-4" /></span>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Supermercado</p>
            <p className="text-xs text-muted-foreground">Análisis de operaciones</p>
          </div>
        </div>
        <nav aria-label="Principal" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:overflow-visible md:pb-0">
          {NAV.filter((n) => !n.roles || can(...n.roles)).map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
              className={cn("flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent",
                isActive(href) ? "bg-accent font-medium text-foreground" : "text-muted-foreground")}>
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>
        <div className="hidden px-4 py-4 md:mt-auto md:block md:absolute md:bottom-0 md:w-56 md:border-t">
          <p className="truncate text-sm font-medium">{user.fullName}</p>
          <p className="mb-2 truncate text-xs text-muted-foreground">{user.roles.join(", ")}</p>
          <Button variant="outline" size="sm" onClick={logout}><LogOut /> Salir</Button>
        </div>
        <Button variant="ghost" size="sm" className="m-2 md:hidden" onClick={logout}><LogOut /> Salir ({user.fullName})</Button>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
