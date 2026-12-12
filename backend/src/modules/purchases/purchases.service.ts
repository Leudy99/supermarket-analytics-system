import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { InventoryRepository } from '../inventory/inventory.repository';
import { Where } from '../../common/sql-where';
import { paginate, toRange } from '../../common/filters.dto';
import { TAX_RATE } from '../../common/constants';
import { CreatePurchaseDto, ListPurchasesDto } from './purchases.dto';

const r2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class PurchasesService {
  constructor(private readonly db: DatabaseService, private readonly inventory: InventoryRepository) {}

  async findAll(q: ListPurchasesDto) {
    const { page, pageSize } = paginate(q);
    const w = new Where().add('p.branch_id = ?', q.branchId).add('p.supplier_id = ?', q.supplierId).range('p.purchased_at', toRange(q));
    const total = await this.db.queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM purchases p ${w.sql()}`, w.params);
    const data = await this.db.query(
      `SELECT p.purchase_id AS "purchaseId", p.purchased_at AS "purchasedAt", p.status, b.name AS branch, s.name AS supplier,
              p.supplier_invoice_number AS "invoiceNumber", p.subtotal, p.tax_total AS "taxTotal", p.total,
              (SELECT COALESCE(SUM(quantity), 0) FROM purchase_details d WHERE d.purchase_id = p.purchase_id) AS units
       FROM purchases p JOIN branches b ON b.branch_id = p.branch_id JOIN suppliers s ON s.supplier_id = p.supplier_id
       ${w.sql()} ORDER BY p.purchased_at ${q.order === 'asc' ? 'ASC' : 'DESC'}, p.purchase_id DESC
       LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, w.params);
    return { data, total: total!.n, page, pageSize };
  }

  /** Compra recibida: encabezado + detalles + entradas de inventario en una transacción. */
  create(dto: CreatePurchaseDto, userId: number) {
    const ids = dto.items.map((i) => i.productId);
    if (new Set(ids).size !== ids.length) throw new UnprocessableEntityException('Producto repetido en la compra');
    return this.db.transaction(async (c) => {
      if (!(await c.query('SELECT 1 FROM branches WHERE branch_id = $1 AND is_active', [dto.branchId])).rowCount) throw new UnprocessableEntityException('Sucursal inválida');
      if (!(await c.query('SELECT 1 FROM suppliers WHERE supplier_id = $1 AND is_active', [dto.supplierId])).rowCount) throw new UnprocessableEntityException('Proveedor inválido');
      if (!(await c.query('SELECT 1 FROM users WHERE user_id = $1 AND is_active', [userId])).rowCount) throw new UnprocessableEntityException('Usuario inválido');
      const products = await this.inventory.lockProducts(c, ids);
      const lines = dto.items.map((it, i) => {
        const p = products.get(it.productId);
        if (!p || !p.active) throw new UnprocessableEntityException(`Producto ${it.productId} inválido`);
        if (!p.fraction && !Number.isInteger(it.quantity)) throw new UnprocessableEntityException(`${p.name} no admite fracciones`);
        const net = r2(it.quantity * it.unitCost), tax = r2(net * TAX_RATE);
        return { n: i + 1, ...it, net, tax, total: r2(net + tax) };
      });
      const subtotal = r2(lines.reduce((a, l) => a + l.net, 0)), tax = r2(lines.reduce((a, l) => a + l.tax, 0));
      const h = await c.query(
        `INSERT INTO purchases (branch_id, supplier_id, user_id, supplier_invoice_number, status, subtotal, tax_total, total)
         VALUES ($1, $2, $3, $4, 'RECEIVED', $5, $6, $7) RETURNING purchase_id`,
        [dto.branchId, dto.supplierId, userId, dto.supplierInvoiceNumber ?? null, subtotal, tax, r2(subtotal + tax)]);
      const purchaseId = Number(h.rows[0].purchase_id);
      for (const l of lines) {
        const d = await c.query(
          `INSERT INTO purchase_details (purchase_id, line_number, product_id, quantity, unit_cost_snapshot, tax_amount, line_total)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING purchase_detail_id`, [purchaseId, l.n, l.productId, l.quantity, l.unitCost, l.tax, l.total]);
        await this.inventory.insertMovements(c, [{ branchId: dto.branchId, productId: l.productId, typeCode: 'PURCHASE', userId: userId, quantityChange: l.quantity, purchaseDetailId: Number(d.rows[0].purchase_detail_id) }]);
      }
      return { purchaseId, total: r2(subtotal + tax) };
    });
  }
}
