# Supermarket Analytics System

Aplicación web para analizar las operaciones de un supermercado con varias sucursales: ventas, productos,
inventario, clientes y devoluciones, con filtros por mes, año y sucursal, comparativas y gráficos.
Incluye inicio de sesión con roles y formularios para registrar ventas y devoluciones.

El proyecto son **dos aplicaciones independientes**, cada una con sus dependencias, variables de entorno y scripts:

| Carpeta | Qué es | Tecnología |
|---|---|---|
| [`backend/`](backend/README.md) | API REST + base de datos (migraciones, seed, Docker) | NestJS · `pg` con SQL parametrizado · PostgreSQL 16 |
| [`frontend/`](frontend/README.md) | Interfaz web | Next.js 16 · TypeScript · Tailwind · shadcn/ui · Recharts |

El frontend solo habla con la API por HTTP (`NEXT_PUBLIC_API_URL`); nunca con PostgreSQL.

## Requisitos
Node.js 20+, [pnpm](https://pnpm.io) 9+ y Docker Desktop (para PostgreSQL).

## Puesta en marcha (dos terminales)

```bash
# Terminal 1 — backend
cd backend
cp .env.example .env        # completa JWT_SECRET (ver abajo)
pnpm install
pnpm db:up                  # PostgreSQL en Docker, puerto 5433
pnpm db:setup               # esquema + catálogos + datos de demostración (BORRA el esquema public)
pnpm start:dev              # API en http://localhost:3001/api

# Terminal 2 — frontend
cd frontend
cp .env.example .env.local
pnpm install
pnpm dev                    # web en http://localhost:3000
```

Genera el secreto JWT (mínimo 32 caracteres) y pégalo en `backend/.env`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## URLs
| Servicio | URL |
|---|---|
| Web | http://localhost:3000 |
| API | http://localhost:3001/api |
| Swagger (documentación de la API) | http://localhost:3001/api/docs |
| PostgreSQL (TablePlus) | `localhost:5433` · usuario `supermarket` · clave `supermarket_dev` · base `supermarket` |

## Usuarios de demostración
Contraseña de todos: `Demo1234!`

| Usuario | Rol | Qué ve |
|---|---|---|
| `admin@supermercado.demo` | ADMIN | Todo |
| `gerente@supermercado.demo` | MANAGER | Todo lo analítico, compras y transferencias (API) |
| `cajero@supermercado.demo` | CASHIER | Ventas (nueva venta, devoluciones) e Inventario |

## Qué probar
- **Dashboard** (gerente/admin): KPIs con variación vs. período anterior, ingresos por mes y sucursal, categorías, métodos de pago, top productos. Cambia año, mes, sucursal y categoría.
- **Ventas**: ordena por fecha/total/unidades, abre una venta para ver su detalle y registrar una devolución; **Nueva venta** descuenta inventario.
- **Inventario**: existencias por sucursal, filtro "bajo el mínimo" y movimientos (compras, ventas, ajustes, transferencias, devoluciones).
- **Clientes**, **Devoluciones**, **Comparativas** (período A vs. B, 2025 vs. 2026).

## Datos de demostración
Ficticios y deterministas: 3 sucursales, 72 productos, 160 clientes, ≈1 300 ventas entre enero 2025 y diciembre 2026,
con compras, transferencias, ajustes y devoluciones coherentes (sin stock negativo). Para reiniciarlos: `pnpm db:setup` en `backend/`.

## Estructura
```
backend/    API NestJS, migraciones SQL (database/), seed, docker-compose.yml, pruebas
frontend/   Next.js: rutas, componentes, cliente de API y sesión
```
Detalles de cada app en [backend/README.md](backend/README.md) y [frontend/README.md](frontend/README.md).
