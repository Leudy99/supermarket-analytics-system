import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { paginate, toRange } from '../../common/filters.dto';
import { ListInventoryDto, ListMovementsDto } from './inventory.dto';

const INV_SORT: Record<string, string> = { product: 'p.name', quantity: 'vi.quantity_on_hand', category: 'c.name', branch: 'b.name' };
const MOV_SORT: Record<string, string> = { date: 'im.occurred_at', quantity: 'ABS(im.quantity_change)', product: 'p.name' };

export interface NewMovement {
  branchId: number; productId: number; typeCode: string; userId: number; quantityChange: number; occurredAt?: string;
  purchaseDetailId?: number; saleDetailId?: number; adjustmentDetailId?: number; transferDetailId?: number;
  returnDetailId?: number; transferDirection?: 'IN' | 'OUT';
}

@Injectable()
export class InventoryRepository {
  constructor(private readonly db: DatabaseService) {}

  async findStock(q: ListInventoryDto) {
    const { page, pageSize } = paginate(q);
    const w = new Where().add('vi.branch_id = ?', q.branchId).add('p.category_id = ?', q.categoryId).raw('p.is_active');
    if (q.search) w.add('(p.name ILIKE ? OR p.sku ILIKE ?)', `%${q.search}%`);
    if (q.lowStockOnly) w.raw('vi.quantity_on_hand < p.minimum_stock');
    const from = `FROM v_branch_inventory vi JOIN branches b ON b.branch_id = vi.branch_id
                  JOIN products p ON p.product_id = vi.product_id JOIN categories c ON c.category_id = p.category_id
                  JOIN units_of_measure u ON u.unit_id = p.unit_id`;
    const total = await this.db.queryOne<{ n: number }>(`SELECT COUNT(*) AS n ${from} ${w.sql()}`, w.params);
    const data = await this.db.query(
      `SELECT b.branch_id AS "branchId", b.name AS branch, p.product_id AS "productId", p.sku, p.name AS product,
              c.name AS category, u.code AS unit, vi.quantity_on_hand AS "quantityOnHand", p.minimum_stock AS "minimumStock",
              vi.quantity_on_hand < p.minimum_stock AS "isLow",
              (vi.quantity_on_hand * p.current_price) AS "retailValue"
       ${from} ${w.sql()}
       ORDER BY ${INV_SORT[q.sortBy ?? 'product']} ${q.order === 'desc' ? 'DESC' : 'ASC'}, p.product_id, b.branch_id
       LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, w.params);
    return { data, total: total!.n, page, pageSize };
  }

  async findMovements(q: ListMovementsDto) {
    const { page, pageSize } = paginate(q);
    const w = new Where().add('im.branch_id = ?', q.branchId).add('im.product_id = ?', q.productId)
      .add('mt.code = ?', q.type).add('p.category_id = ?', q.categoryId).range('im.occurred_at', toRange(q));
    const from = `FROM inventory_movements im JOIN movement_types mt ON mt.movement_type_id = im.movement_type_id
                  JOIN products p ON p.product_id = im.product_id JOIN branches b ON b.branch_id = im.branch_id`;
    const total = await this.db.queryOne<{ n: number }>(`SELECT COUNT(*) AS n ${from} ${w.sql()}`, w.params);
    const data = await this.db.query(
      `SELECT im.movement_id AS "movementId", im.occurred_at AS "occurredAt", b.name AS branch, p.name AS product,
              mt.code AS "typeCode", mt.name AS type, mt.direction, im.quantity_change AS "quantityChange",
              CASE WHEN im.purchase_detail_id IS NOT NULL THEN 'Compra' WHEN im.sale_detail_id IS NOT NULL THEN 'Venta'
                   WHEN im.adjustment_detail_id IS NOT NULL THEN 'Ajuste' WHEN im.transfer_detail_id IS NOT NULL THEN 'Transferencia'
                   ELSE 'Devolución' END AS source
       ${from} ${w.sql()}
       ORDER BY ${MOV_SORT[q.sortBy ?? 'date']} ${q.order === 'asc' ? 'ASC' : 'DESC'}, im.movement_id DESC
       LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, w.params);
    return { data, total: total!.n, page, pageSize };
  }

  // ---- utilidades transaccionales compartidas por ventas, compras, transferencias y devoluciones ----

  /** Bloquea filas de productos (orden fijo => sin deadlocks) y devuelve sus datos vigentes. */
  async lockProducts(c: PoolClient, ids: number[]) {
    const r = await c.query(
      `SELECT p.product_id, p.name, p.current_price, p.is_active, u.allows_fraction
       FROM products p JOIN units_of_measure u ON u.unit_id = p.unit_id
       WHERE p.product_id = ANY($1::bigint[]) ORDER BY p.product_id FOR UPDATE OF p`, [ids]);
    return new Map<number, { name: string; price: number; active: boolean; fraction: boolean }>(
      r.rows.map((x) => [Number(x.product_id), { name: x.name, price: Number(x.current_price), active: x.is_active, fraction: x.allows_fraction }]));
  }

  async stockOnHand(c: PoolClient, branchId: number, ids: number[]) {
    const r = await c.query(
      `SELECT product_id, COALESCE(SUM(quantity_change), 0) AS qty FROM inventory_movements
       WHERE branch_id = $1 AND product_id = ANY($2::bigint[]) GROUP BY product_id`, [branchId, ids]);
    return new Map<number, number>(r.rows.map((x) => [Number(x.product_id), Number(x.qty)]));
  }

  async insertMovements(c: PoolClient, rows: NewMovement[]) {
    for (const m of rows) {
      await c.query(
        `INSERT INTO inventory_movements (branch_id, product_id, movement_type_id, user_id, quantity_change, occurred_at,
            purchase_detail_id, sale_detail_id, adjustment_detail_id, transfer_detail_id, return_detail_id, transfer_direction)
         VALUES ($1, $2, (SELECT movement_type_id FROM movement_types WHERE code = $3), $4, $5, COALESCE($6::timestamptz, NOW()),
                 $7, $8, $9, $10, $11, $12)`,
        [m.branchId, m.productId, m.typeCode, m.userId, m.quantityChange, m.occurredAt ?? null,
         m.purchaseDetailId ?? null, m.saleDetailId ?? null, m.adjustmentDetailId ?? null, m.transferDetailId ?? null,
         m.returnDetailId ?? null, m.transferDirection ?? null]);
    }
  }
}
