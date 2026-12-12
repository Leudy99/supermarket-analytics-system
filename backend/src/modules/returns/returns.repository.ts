import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { paginate, toRange } from '../../common/filters.dto';
import { ListReturnsDto } from './returns.dto';

@Injectable()
export class ReturnsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findPage(q: ListReturnsDto) {
    const { page, pageSize } = paginate(q);
    const w = new Where().add('r.branch_id = ?', q.branchId).range('r.returned_at', toRange(q))
      .add('EXISTS (SELECT 1 FROM return_details x JOIN sale_details sd ON sd.sale_detail_id = x.sale_detail_id JOIN products p ON p.product_id = sd.product_id WHERE x.return_id = r.return_id AND p.category_id = ?)', q.categoryId);
    const total = await this.db.queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM returns r ${w.sql()}`, w.params);
    const sort = q.sortBy === 'refund' ? 'refund' : 'r.returned_at';
    const data = await this.db.query(
      `SELECT r.return_id AS "returnId", r.returned_at AS "returnedAt", r.status, b.name AS branch,
              s.receipt_number AS "receiptNumber",
              (SELECT COALESCE(SUM(refund_amount), 0) FROM return_details WHERE return_id = r.return_id) AS refund,
              (SELECT string_agg(DISTINCT rr.name, ', ') FROM return_details rd JOIN return_reasons rr ON rr.return_reason_id = rd.return_reason_id WHERE rd.return_id = r.return_id) AS reasons,
              (SELECT string_agg(DISTINCT p.name, ', ') FROM return_details rd JOIN sale_details sd ON sd.sale_detail_id = rd.sale_detail_id JOIN products p ON p.product_id = sd.product_id WHERE rd.return_id = r.return_id) AS products
       FROM returns r JOIN branches b ON b.branch_id = r.branch_id JOIN sales s ON s.sale_id = r.original_sale_id
       ${w.sql()} ORDER BY ${sort} ${q.order === 'asc' ? 'ASC' : 'DESC'}, r.return_id DESC
       LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, w.params);
    return { data, total: total!.n, page, pageSize };
  }

  catalogs() {
    return Promise.all([
      this.db.query('SELECT return_reason_id AS "id", name FROM return_reasons WHERE is_active ORDER BY name'),
      this.db.query('SELECT return_disposition_id AS "id", code, name, restock_allowed AS "restockAllowed" FROM return_dispositions ORDER BY name'),
    ]).then(([reasons, dispositions]) => ({ reasons, dispositions }));
  }
}
