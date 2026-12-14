# Supermarket Analytics System

Banco de datos de un supermercado con varias sucursales (proyecto de Sistemas y Tecnología de la Información).
Muestra ventas, productos, inventario, clientes y devoluciones con indicadores, gráficos y comparativas,
para apoyar la toma de decisiones. Es de solo consulta: no registra operaciones ni pide inicio de sesión.

**Autor:** Leudy Luna.

## Qué muestra

- **Dashboard:** indicadores principales y su variación frente al período anterior.
- **Ventas:** listado con el detalle de cada venta.
- **Productos:** los más y menos vendidos.
- **Inventario:** existencias por sucursal, productos bajo el mínimo y movimientos.
- **Clientes** y **Devoluciones**.
- **Comparativas:** un período frente al anterior de igual duración.
- **Filtros** por período (rango de años o meses), sucursal y categoría.

Los datos son ficticios: 3 sucursales, 72 productos, 160 clientes y unas 2 000 ventas entre 2024 y 2026.

## Requisitos

| Herramienta | Versión | Probado con |
|---|---|---|
| Node.js | 20.9 o superior | 22.15.1 |
| pnpm | 9 (fijado en `package.json`) | 9.15.9 |
| Docker Desktop | debe estar **abierto** | 29.4.1 |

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

Abre <http://localhost:3000>. El backend levanta PostgreSQL y carga los datos la primera vez.

Para ver la base de datos (por ejemplo con TablePlus): `localhost:5433`, usuario `supermarket`,
clave `supermarket_dev`, base `supermarket`. La documentación de la API está en <http://localhost:3001/api/docs>.

## Pruebas

```bash
cd backend
pnpm test
cd ../frontend
npx tsc --noEmit && pnpm build
```

## Estructura

```
backend/    NestJS + PostgreSQL (API REST, migraciones y datos de demostración)
frontend/   Next.js + TypeScript + Tailwind + shadcn/ui
```
