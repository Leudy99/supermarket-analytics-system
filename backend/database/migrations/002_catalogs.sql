-- 002: catálogos iniciales

INSERT INTO units_of_measure (code, name, allows_fraction) VALUES
 ('UN', 'Unidad', FALSE),
 ('KG', 'Kilogramo', TRUE),
 ('LB', 'Libra', TRUE),
 ('LT', 'Litro', TRUE),
 ('PK', 'Paquete', FALSE);

INSERT INTO payment_methods (code, name) VALUES
 ('CASH', 'Efectivo'),
 ('CARD', 'Tarjeta'),
 ('TRANSFER', 'Transferencia');

INSERT INTO movement_types (code, name, direction) VALUES
 ('PURCHASE', 'Entrada por compra', 'IN'),
 ('SALE', 'Salida por venta', 'OUT'),
 ('ADJUST_IN', 'Ajuste positivo', 'IN'),
 ('ADJUST_OUT', 'Ajuste negativo', 'OUT'),
 ('TRANSFER_IN', 'Entrada por transferencia', 'IN'),
 ('TRANSFER_OUT', 'Salida por transferencia', 'OUT'),
 ('RETURN_IN', 'Reingreso por devolución', 'IN');

INSERT INTO return_reasons (name) VALUES
 ('Producto dañado'),
 ('Producto vencido'),
 ('Error en el pedido'),
 ('Cliente insatisfecho'),
 ('Producto defectuoso');

INSERT INTO return_dispositions (code, name, restock_allowed) VALUES
 ('RESTOCK', 'Reingresar al inventario', TRUE),
 ('DISCARD', 'Desechar', FALSE),
 ('SUPPLIER', 'Devolver al proveedor', FALSE);

INSERT INTO roles (name) VALUES ('ADMIN'), ('MANAGER'), ('CASHIER');
