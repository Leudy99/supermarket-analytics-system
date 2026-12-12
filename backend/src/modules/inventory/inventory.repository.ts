import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { paginate, toRange } from '../../common/filters.dto';
import { ListInventoryDto, ListMovementsDto } from './inventory.dto';

const INV_SORT: Record<string, string> = { product: 'p.name', quantity: 'vi.quantity_on_hand', category: 'c.name', branch: 'b.name' };
const MOV_SORT: Record<string, string> = { date: 'im.occurred_at', quantity: 'ABS(im.quantity_change)', product: 'p.name' };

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
}
