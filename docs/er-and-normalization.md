# Modelo entidad-relación y normalización

El diagrama ER completo y el DDL están en el documento de contexto del proyecto; la implementación vive en
[`database/migrations/001_initial_schema.sql`](../database/migrations/001_initial_schema.sql).

```mermaid
erDiagram
    BRANCHES ||--o{ SALES : registra
    BRANCHES ||--o{ PURCHASES : recibe
    BRANCHES ||--o{ STOCK_ADJUSTMENTS : realiza
    BRANCHES ||--o{ STOCK_TRANSFERS : "origen/destino"
    BRANCHES ||--o{ RETURNS : procesa
    BRANCHES ||--o{ INVENTORY_MOVEMENTS : afecta
    CATEGORIES ||--o{ PRODUCTS : clasifica
    CATEGORIES o|--o{ CATEGORIES : padre
    PRODUCTS ||--o{ SALE_DETAILS : vendido
    PRODUCTS ||--o{ PURCHASE_DETAILS : comprado
    PRODUCTS ||--o{ INVENTORY_MOVEMENTS : mueve
    PRODUCTS ||--o{ PRODUCT_SUPPLIERS : ofrece
    SUPPLIERS ||--o{ PRODUCT_SUPPLIERS : abastece
    SUPPLIERS ||--o{ PURCHASES : provee
    CUSTOMERS o|--o{ SALES : realiza
    SALES ||--|{ SALE_DETAILS : contiene
    SALES ||--o{ SALE_PAYMENTS : recibe
    SALES ||--o{ RETURNS : origina
    RETURNS ||--|{ RETURN_DETAILS : contiene
    SALE_DETAILS ||--o{ RETURN_DETAILS : identifica
    RETURNS ||--o{ RETURN_PAYMENTS : reembolsa
    PURCHASES ||--|{ PURCHASE_DETAILS : contiene
    STOCK_ADJUSTMENTS ||--|{ STOCK_ADJUSTMENT_DETAILS : contiene
    STOCK_TRANSFERS ||--|{ STOCK_TRANSFER_DETAILS : contiene
    MOVEMENT_TYPES ||--o{ INVENTORY_MOVEMENTS : clasifica
    USERS ||--o{ USER_ROLES : tiene
    ROLES ||--o{ USER_ROLES : asigna
```

## Justificación de normalización (3FN)

- **1FN**: todas las columnas son atómicas; las líneas de venta/compra/ajuste/transferencia/devolución están en tablas
  de detalle, no en listas dentro del encabezado.
- **2FN**: en tablas con clave compuesta (`product_suppliers`, `user_roles`) los atributos dependen de la clave
  completa. Los detalles usan clave sustituta y una restricción única natural (`sale_id, line_number`).
- **3FN**: los atributos que dependen de otra entidad se extraen a su tabla: categoría, marca, unidad de medida,
  método de pago, motivo y destino de devolución, tipo de movimiento. No hay dependencias transitivas
  (p. ej. el nombre de la categoría no se repite en `products`).
- **Desnormalización deliberada y acotada**: `unit_price_snapshot` y `unit_cost_snapshot` guardan el precio/costo
  *histórico* de cada línea (si cambia `products.current_price` no deben cambiar las ventas pasadas), y los totales
  del encabezado (`sales.total`...) se guardan como valor confirmado del documento; el servicio los recalcula y
  valida al confirmar.
- **Existencias sin duplicar**: el saldo no se almacena; la vista `v_branch_inventory` suma `inventory_movements`,
  por lo que el saldo no puede divergir del historial.
- **Trazabilidad**: los documentos confirmados nunca se borran; se anulan por estado (`CANCELLED`, `REJECTED`...).
- **Integridad declarativa**: `CHECK` de signos/cantidades, `num_nonnulls(...) = 1` para que cada movimiento tenga
  exactamente un documento origen, e índice único parcial para el par de movimientos de cada transferencia.
