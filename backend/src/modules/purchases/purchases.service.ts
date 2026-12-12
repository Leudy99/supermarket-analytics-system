import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { paginate, toRange } from '../../common/filters.dto';
import { ListPurchasesDto } from './purchases.dto';

@Injectable()
export class PurchasesService {
  constructor(private readonly db: DatabaseService) {}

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
}
