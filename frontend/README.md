# Frontend — Supermarket web

Next.js 16 (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Recharts. Consume la API del backend por HTTP.

## Puesta en marcha
```bash
pnpm install
pnpm dev                    # http://localhost:3000
pnpm build && pnpm start # producción
```
Requiere el backend en marcha. La URL de la API se puede cambiar en `.env.local` (ver `.env.example`). No hay inicio de sesión: es una aplicación de consulta.

## Pantallas
Dashboard · Ventas (con detalle) · Productos · Inventario (existencias y movimientos) · Clientes · Devoluciones · Comparativas.
Todas de solo lectura, con filtros de año, mes, sucursal y categoría.

## Estructura
```
src/app/            rutas
src/components/     shell, filtros, gráficos, kit de UI y componentes shadcn (ui/)
src/lib/            cliente de API (GET), filtros globales, formato
src/hooks/          useApi (GET reactivo con cancelación y reload)
```
