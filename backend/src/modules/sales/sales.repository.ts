import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { paginate, toRange } from '../../common/filters.dto';
import { ListSalesDto } from './sales.dto';

const SORT: Record<string, string> = { date: 's.sold_at', total: 's.total', quantity: 'units' };

@Injectable()
export class SalesRepository {
  constructor(private readonly db: DatabaseService) {}

  async findPage(q: ListSalesDto) {
    const { page, pageSize } = paginate(q);
    const w = new Where()
      .add('s.branch_id = ?', q.branchId)
      .add('s.customer_id = ?', q.customerId)
      .add('s.status = ?', q.status)
      .range('s.sold_at', toRange(q))
      .add('EXISTS (SELECT 1 FROM sale_details d WHERE d.sale_id = s.sale_id AND d.product_id = ?)', q.productId)
      .add('EXISTS (SELECT 1 FROM sale_details d JOIN products p ON p.product_id = d.product_id WHERE d.sale_id = s.sale_id AND p.category_id = ?)', q.categoryId);
    const total = await this.db.queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM sales s ${w.sql()}`, w.params);
    const data = await this.db.query(
      `SELECT s.sale_id AS "saleId", s.receipt_number AS "receiptNumber", s.sold_at AS "soldAt", s.status,
              b.branch_id AS "branchId", b.name AS branch,
              CASE WHEN c.customer_id IS NULL THEN NULL ELSE c.first_name || ' ' || c.last_name END AS customer,
              (SELECT COALESCE(SUM(d.quantity), 0) FROM sale_details d WHERE d.sale_id = s.sale_id) AS units,
              (SELECT COUNT(*) FROM sale_details d WHERE d.sale_id = s.sale_id) AS lines,
              (SELECT string_agg(DISTINCT pm.name, ', ') FROM sale_payments sp
                 JOIN payment_methods pm ON pm.payment_method_id = sp.payment_method_id WHERE sp.sale_id = s.sale_id) AS "paymentMethods",
              s.subtotal, s.discount_total AS "discountTotal", s.tax_total AS "taxTotal", s.total
       FROM sales s JOIN branches b ON b.branch_id = s.branch_id LEFT JOIN customers c ON c.customer_id = s.customer_id
       ${w.sql()}
       ORDER BY ${SORT[q.sortBy ?? 'date']} ${q.order === 'asc' ? 'ASC' : 'DESC'}, s.sale_id DESC
       LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, w.params);
    return { data, total: total!.n, page, pageSize };
  }

  paymentMethods() {
    return this.db.query(`SELECT payment_method_id AS id, code, name FROM payment_methods WHERE is_active ORDER BY payment_method_id`);
  }

  async findDetail(id: number) {
    const sale = await this.db.queryOne(
      `SELECT s.sale_id AS "saleId", s.receipt_number AS "receiptNumber", s.sold_at AS "soldAt", s.status,
              b.name AS branch, b.branch_id AS "branchId",
              CASE WHEN c.customer_id IS NULL THEN NULL ELSE c.first_name || ' ' || c.last_name END AS customer,
              u.full_name AS "cashier", s.subtotal, s.discount_total AS "discountTotal", s.tax_total AS "taxTotal", s.total
       FROM sales s JOIN branches b ON b.branch_id = s.branch_id JOIN users u ON u.user_id = s.user_id
       LEFT JOIN customers c ON c.customer_id = s.customer_id WHERE s.sale_id = $1`, [id]);
    if (!sale) return null;
    const items = await this.db.query(
      `SELECT d.sale_detail_id AS "saleDetailId", d.line_number AS "lineNumber", p.name AS product, p.sku,
              d.quantity, d.unit_price_snapshot AS "unitPrice", d.discount_amount AS "discountAmount",
              d.tax_amount AS "taxAmount", d.line_total AS "lineTotal",
              COALESCE((SELECT SUM(rd.quantity) FROM return_details rd JOIN returns r ON r.return_id = rd.return_id
                        WHERE rd.sale_detail_id = d.sale_detail_id AND r.status = 'APPROVED'), 0) AS "returnedQuantity"
       FROM sale_details d JOIN products p ON p.product_id = d.product_id WHERE d.sale_id = $1 ORDER BY d.line_number`, [id]);
    const payments = await this.db.query(
      `SELECT pm.name AS method, sp.amount, sp.paid_at AS "paidAt" FROM sale_payments sp
       JOIN payment_methods pm ON pm.payment_method_id = sp.payment_method_id WHERE sp.sale_id = $1 ORDER BY sp.sale_payment_id`, [id]);
    return { ...sale, items, payments };
  }

  // ---- operaciones dentro de una transacción (reciben el client) ----
  async lockBranchAndNextReceipt(c: PoolClient, branchId: number) {
    const b = await c.query('SELECT code, is_active FROM branches WHERE branch_id = $1 FOR UPDATE', [branchId]);
    if (!b.rows[0]) return null;
    const n = await c.query(
      `SELECT COALESCE(MAX(substring(receipt_number from '[0-9]+$')::int), 0) + 1 AS next FROM sales WHERE branch_id = $1`, [branchId]);
    return { code: b.rows[0].code as string, isActive: b.rows[0].is_active as boolean, next: n.rows[0].next as number };
  }
}
