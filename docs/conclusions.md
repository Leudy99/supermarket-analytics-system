# Conclusiones: decisiones que el sistema puede apoyar

> Las cifras provienen del **conjunto de datos de demostración (ficticio y generado con semilla fija)**. Sirven para
> ilustrar el tipo de decisión que cada informe permite; no describen un negocio real. Valores de 2026 (año completo
> hasta el 10-dic-2026), importes con impuesto.

## 1. Rendimiento por sucursal
| Sucursal | Ingresos | Participación | Ticket promedio | Devoluciones |
|---|---|---|---|---|
| Centro | 199 375 | 46,6 % | 709,52 | 9 647 |
| Norte | 130 145 | 30,4 % | 641,11 | 9 540 |
| Sur | 98 632 | 23,0 % | 648,89 | 3 609 |

- **Centro** concentra casi la mitad de los ingresos y tiene el ticket más alto: candidata a priorizar surtido,
  horarios extendidos o más cajas.
- **Norte** devuelve casi tanto dinero como Centro con 35 % menos ingresos (7,3 % vs. 4,8 %): conviene revisar
  calidad de despacho/preparación de pedidos allí (motivo líder de devolución: "error en el pedido").
- **Sur** es la más pequeña pero con menor tasa de devolución (3,7 %).

*Dashboard → Comparativas.*

## 2. Mezcla de productos y categorías
- Lácteos (+ Quesos), Cuidado Personal y Carnes concentran más del 50 % de los ingresos. Frutas y Verduras,
  Snacks y Panadería aportan < 4 % cada una: decidir si se mantienen por tráfico/servicio o se reduce espacio.
- El ranking de productos permite separar los de **alta rotación** (proteger disponibilidad) de los de cola larga.

*Productos y Dashboard (por ingresos o unidades).*

## 3. Estacionalidad y planificación de compras
- En 2025 diciembre fue el mejor mes (≈ 61 600, 1,7× el promedio mensual), reflejando el patrón de fiestas
  incorporado al seed: comprar y dotar de personal con anticipación a noviembre.
- La comparación año contra año por mes (Comparativas) detecta si el crecimiento es sostenido o puntual.

## 4. Inventario y reposición
- Hay **24 combinaciones producto-sucursal bajo el stock mínimo** al cierre. La vista de existencias con filtro
  "bajo el mínimo" produce la lista de reposición; las transferencias entre sucursales permiten cubrir faltantes
  antes de comprar.
- El historial de movimientos (compras, ventas, ajustes, transferencias, devoluciones) permite auditar de dónde
  sale cada diferencia; los ajustes negativos frecuentes de un producto indican merma a investigar.

## 5. Clientes
- 59,5 % de los ingresos (254 852 de 428 152) proviene de clientes registrados; el 40,5 % restante son ventas ocasionales
  sin dato de cliente: oportunidad para incentivar el registro/fidelización.
- Segmentación por frecuencia: 5 clientes con 10+ compras suman 36 096; los de 5 a 9 compras (21 clientes) aportan
  76 402. Acciones de retención se justifican primero en estos grupos; los 48 clientes de una sola visita son
  objetivo de reactivación.

## 6. Devoluciones y calidad
- Las devoluciones fueron 5,3 % de los ingresos (22 797). Los motivos "error en el pedido" y "producto vencido"
  suman 60 % del monto: ambos son **evitables** (proceso de picking y rotación FEFO).
- Del producto devuelto, solo 46 % del monto reingresa al inventario; el 54 % se desecha o vuelve al proveedor,
  por lo que conviene negociar reposición/crédito con proveedores para lo "devuelto al proveedor".

## 7. Medios de pago
- Efectivo 44,7 %, tarjeta 36,3 %, transferencia 18,9 %. Un peso alto de efectivo implica costos de manejo y
  arqueo; el dato respalda decisiones sobre promociones por medio de pago o infraestructura de cobro.

## Limitaciones
- Datos sintéticos, un único año completo comparable (2025) y sin costos de venta en el informe (hay costos
  históricos de compra en `purchase_details`; un informe de margen es una extensión natural).
- Los períodos parciales (dic-2026) no son comparables con meses completos.
