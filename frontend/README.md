# Frontend — Supermarket web

Next.js 16 (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Recharts. Consume la API del backend por HTTP.

## Puesta en marcha
```bash
cp .env.example .env.local     # NEXT_PUBLIC_API_URL (por defecto http://localhost:3001/api)
npm install
npm run dev                    # http://localhost:3000
npm run build && npm start     # producción
```
Requiere el backend en marcha. Credenciales de demo: `gerente@supermercado.demo` / `Demo1234!`
(`cajero@…` solo ve Ventas e Inventario; `admin@…` ve todo).

## Pantallas
Login · Dashboard · Ventas (detalle, nueva venta, devoluciones) · Productos · Inventario (existencias y movimientos) ·
Clientes · Devoluciones · Comparativas. El menú se adapta al rol del usuario.

## Estructura
```
src/app/            rutas
src/components/     shell, filtros, gráficos, kit de UI y componentes shadcn (ui/)
src/lib/            cliente de API, sesión (auth), filtros globales, formato
src/hooks/          useApi (GET reactivo con cancelación y reload)
```
La sesión guarda el JWT en `sessionStorage` y lo envía como `Authorization: Bearer`; un 401 cierra la sesión.
