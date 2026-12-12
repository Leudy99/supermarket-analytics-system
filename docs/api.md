# API REST

Base: `http://localhost:3001/api` · Swagger interactivo: `/api/docs`. Los DTOs se validan (`whitelist` +
`forbidNonWhitelisted`): parámetros desconocidos o inválidos devuelven `400`; reglas de negocio incumplidas, `422`.

## Filtros comunes
| Parámetro | Descripción |
|---|---|
| `branchId` | Sucursal |
| `year`, `month` | Período (`month` requiere `year`) |
| `from`, `to` | Rango `[from, to)` (`to` exclusivo); alternativa a year/month |
| `categoryId` | Categoría |
| `page`, `pageSize`, `sortBy`, `order` | Paginación y orden (`sortBy` en lista blanca por endpoint) |

Los rangos se traducen a `>= inicio AND < fin` en zona `America/Santo_Domingo` para aprovechar los índices de fecha.
**Ingreso** = suma de `sale_details.line_total` (con impuesto) de ventas `COMPLETED`.

## Consulta
| Endpoint | Notas |
|---|---|
| `GET /branches`, `/branches/:id` | |
| `GET /categories`, `/suppliers` | |
| `GET /products` | `categoryId, search, sortBy=name\|price\|sku\|category` |
| `GET /customers` | `search` |
| `GET /sales` | filtros comunes + `customerId, productId, status`; `sortBy=date\|total\|quantity` |
| `GET /sales/:id` | encabezado, líneas (con cantidad devuelta) y pagos |
| `GET /inventory` | existencias por producto/sucursal; `search, lowStockOnly`; `sortBy=product\|quantity\|category\|branch` |
| `GET /inventory/movements` | `productId, type` (código de tipo de movimiento) + período; `sortBy=date\|quantity\|product` |
| `GET /purchases`, `/transfers`, `/returns` | `/returns/catalogs` devuelve motivos y destinos |

## Analítica
| Endpoint | Devuelve |
|---|---|
| `GET /analytics/summary` | KPIs del período, del período anterior y variación %, productos bajo mínimo |
| `GET /analytics/sales-by-month` | año × mes × sucursal (omitir `year` para comparar años) |
| `GET /analytics/sales-by-day` | ingresos por día |
| `GET /analytics/branch-comparison` | ingresos, ventas, ticket, unidades, devoluciones y participación por sucursal |
| `GET /analytics/top-products` | `limit, sortBy=revenue\|quantity\|name, order` |
| `GET /analytics/sales-by-category` | ingresos y participación |
| `GET /analytics/payment-methods` | monto y participación |
| `GET /analytics/returns` | por motivo, producto, sucursal, destino y mes |
| `GET /analytics/customer-summary` | mejores clientes, segmentos por frecuencia, registrados vs. ocasionales |

## Escritura (transaccional)
Cada operación corre en **una transacción PostgreSQL**; los totales y precios se calculan en el servidor, nunca se
confían los del navegador.

| Endpoint | Reglas aplicadas |
|---|---|
| `POST /sales` | bloquea filas de producto (`FOR UPDATE`, orden fijo) y valida stock; sin stock negativo; fracciones solo si la unidad lo permite; pagos = total; número de recibo bajo bloqueo de sucursal |
| `POST /returns` | línea pertenece a la venta; devuelto acumulado ≤ vendido (con bloqueo de línea); reembolso ≤ saldo de la venta; pagos = reembolso; solo destinos `restock_allowed` reingresan stock |
| `POST /purchases` | compra `RECEIVED` + entradas de inventario |
| `POST /transfers` | origen ≠ destino; stock suficiente en origen; movimiento de salida y de entrada |

El usuario que registra la operación sale del token (no se envía `userId`).

Ejemplo:
```json
POST /api/sales
{ "branchId": 1, "customerId": null,
  "items": [{ "productId": 1, "quantity": 2 }],
  "payments": [{ "paymentMethodId": 1, "amount": 200.60 }] }
```
## Autenticación y roles
`POST /api/auth/login` `{ email, password }` → `{ accessToken, user }`. Enviar `Authorization: Bearer <token>` en todo
lo demás (`GET /api/auth/me` devuelve el usuario). Tras 5 intentos fallidos por correo se bloquea 15 min (`429`).

| Rol | Acceso |
|---|---|
| `CASHIER` | consulta de ventas, inventario, catálogos; `POST /sales`, `POST /returns` |
| `MANAGER` | todo lo anterior + `/analytics/*`, `/suppliers`, `/purchases`, `/transfers` |
| `ADMIN` | todo |

`GET /api/sales/config` devuelve la tasa de impuesto y los métodos de pago para armar una venta.
