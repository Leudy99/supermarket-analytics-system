import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { ListCustomersDto } from './customers.dto';

@Injectable()
export class CustomersRepository {
  constructor(private readonly db: DatabaseService) {}

  async findPage(q: ListCustomersDto) {
    const page = q.page ?? 1, size = q.pageSize ?? 50;
    const w = new Where();
    if (q.search) w.add(`(c.first_name || ' ' || c.last_name ILIKE ? OR c.customer_code ILIKE ?)`, `%${q.search}%`);
    const total = await this.db.queryOne<{ n: number }>(`SELECT COUNT(*) AS n FROM customers c ${w.sql()}`, w.params);
    const data = await this.db.query(
      `SELECT c.customer_id AS "customerId", c.customer_code AS "customerCode",
              c.first_name || ' ' || c.last_name AS name, c.phone, c.email, c.created_at AS "createdAt"
       FROM customers c ${w.sql()} ORDER BY c.customer_code LIMIT ${size} OFFSET ${(page - 1) * size}`, w.params);
    return { data, total: total!.n, page, pageSize: size };
  }
}
