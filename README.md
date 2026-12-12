# Supermarket Analytics System

Aplicación web para analizar las operaciones de un supermercado con varias sucursales: ventas, productos,
inventario, clientes y devoluciones, con filtros por mes, año y sucursal, comparativas y gráficos.

El proyecto son **dos aplicaciones independientes**, cada una con sus dependencias, variables de entorno y scripts:

| Carpeta | Qué es | Tecnología |
|---|---|---|
| [`backend/`](backend/README.md) | API REST + base de datos (migraciones, seed, Docker) | NestJS · `pg` con SQL parametrizado · PostgreSQL 16 |
| [`frontend/`](frontend/README.md) | Interfaz web | Next.js 16 · TypeScript · Tailwind · shadcn/ui · Recharts |

El frontend solo habla con la API por HTTP (`NEXT_PUBLIC_API_URL`); nunca con PostgreSQL.

## Inicio rápido (dos terminales)

```bash
# Terminal 1 — backend (requiere Docker Desktop)
cd backend
cp .env.example .env        # y completa JWT_SECRET (ver README del backend)
pnpm install
pnpm db:up               # PostgreSQL en Docker (puerto 5433)
pnpm db:setup            # migraciones + datos de demostración
pnpm start:dev           # http://localhost:3001/api  ·  Swagger: /api/docs

# Terminal 2 — frontend
cd frontend
cp .env.example .env.local
pnpm install
pnpm dev                 # http://localhost:3000
```

Usuarios de demostración (contraseña `Demo1234!`): `admin@`, `gerente@` y `cajero@supermercado.demo`.

## Documentación de la API
Swagger interactivo en `http://localhost:3001/api/docs` con el backend en marcha.
