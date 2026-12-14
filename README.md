# Supermarket Analytics System

Aplicación web para analizar las operaciones de un supermercado con varias sucursales: ventas, productos,
inventario, clientes y devoluciones, con filtros por período (selector de rango de años o meses) y sucursal, comparativas y gráficos.
Es un **banco de datos de solo consulta**: muestra información e indicadores para apoyar decisiones; no registra operaciones ni requiere inicio de sesión.

El proyecto son **dos aplicaciones independientes**, cada una con sus dependencias, variables de entorno y scripts:

| Carpeta | Qué es | Tecnología |
|---|---|---|
| [`backend/`](backend/README.md) | API REST + base de datos (migraciones, seed, Docker) | NestJS · `pg` con SQL parametrizado · PostgreSQL 16 |
| [`frontend/`](frontend/README.md) | Interfaz web | Next.js 16 · TypeScript · Tailwind · shadcn/ui · Recharts |

El frontend solo habla con la API por HTTP (`NEXT_PUBLIC_API_URL`); nunca con PostgreSQL.

## Requisitos
Node.js 20+, [pnpm](https://pnpm.io) 9+ y Docker Desktop **abierto** (para PostgreSQL).

## Ejecutar

Backend (puerto 3001):

```bash
cd backend
pnpm install
pnpm dev
```

Frontend (puerto 3000), en otra terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

Abre <http://localhost:3000>. No hay que crear archivos `.env`: los valores por defecto ya funcionan.
El `pnpm dev` del backend levanta PostgreSQL, aplica las migraciones y, si la base está vacía, carga los datos de demostración.

## URLs
| Servicio | URL |
|---|---|
| Web | http://localhost:3000 |
| API | http://localhost:3001/api |
| Swagger (documentación de la API) | http://localhost:3001/api/docs |
| PostgreSQL (TablePlus) | `localhost:5433` · usuario `supermarket` · clave `supermarket_dev` · base `supermarket` |

## Qué probar
- **Dashboard**: KPIs con variación vs. período anterior, ingresos por mes y sucursal, categorías, métodos de pago, top productos. Cambia año, mes, sucursal y categoría.
- **Ventas**: ordena por fecha/total/unidades y abre una venta para ver su detalle.
- **Inventario**: existencias por sucursal, filtro "bajo el mínimo" y movimientos (compras, ventas, ajustes, transferencias, devoluciones).
- **Clientes**, **Devoluciones**, **Comparativas** (período A vs. B, entre cualquier mes o año de 2024 a 2026).

## Datos de demostración
Ficticios y deterministas: 3 sucursales, 72 productos, 160 clientes, ≈2 000 ventas entre enero 2024 y diciembre 2026,
con compras, transferencias, ajustes y devoluciones coherentes (sin stock negativo). Para recargarlos (borra la base): `pnpm db:setup` en `backend/`.

## Estructura
```
backend/    API NestJS, migraciones SQL (database/), seed, docker-compose.yml, pruebas
frontend/   Next.js: rutas, componentes, cliente de API (solo GET) y filtros
```
Detalles de cada app en [backend/README.md](backend/README.md) y [frontend/README.md](frontend/README.md).
