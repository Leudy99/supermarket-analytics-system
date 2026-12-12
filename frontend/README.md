# Frontend — Supermarket web

Next.js 16 (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Recharts. Consume la API del backend por HTTP.

## Puesta en marcha
```bash
cp .env.example .env.local     # NEXT_PUBLIC_API_URL (por defecto http://localhost:3001/api)
pnpm install
pnpm dev                    # http://localhost:3000
pnpm build && pnpm start # producción
```
Requiere el backend en marcha. No hay inicio de sesión: es una aplicación de consulta.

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
