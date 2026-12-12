import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { ListProductsDto } from './products.dto';

const SORT: Record<string, string> = { name: 'p.name', price: 'p.current_price', sku: 'p.sku', category: 'c.name' };

@Injectable()
export class ProductsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findPage(q: ListProductsDto) {
    const w = new Where().add('p.category_id = ?', q.categoryId);
    if (q.search) w.add('(p.name ILIKE ? OR p.sku ILIKE ?)', `%${q.search}%`);
    return this.run(q, w);
  }

  private async run(q: ListProductsDto, w: Where) {
    const page = q.page ?? 1, size = q.pageSize ?? 50;
    const from = `FROM products p JOIN categories c ON c.category_id = p.category_id
                  JOIN units_of_measure u ON u.unit_id = p.unit_id LEFT JOIN brands b ON b.brand_id = p.brand_id`;
    const total = await this.db.queryOne<{ n: number }>(`SELECT COUNT(*) AS n ${from} ${w.sql()}`, w.params);
    const data = await this.db.query(
      `SELECT p.product_id AS "productId", p.sku, p.barcode, p.name, c.category_id AS "categoryId", c.name AS category,
              b.name AS brand, u.code AS unit, p.current_price AS "currentPrice", p.minimum_stock AS "minimumStock",
              p.is_active AS "isActive"
       ${from} ${w.sql()}
       ORDER BY ${SORT[q.sortBy ?? 'name']} ${q.order === 'desc' ? 'DESC' : 'ASC'}, p.product_id
       LIMIT ${size} OFFSET ${(page - 1) * size}`, w.params);
    return { data, total: total!.n, page, pageSize: size };
  }

  findById(id: number) {
    return this.db.queryOne(
      `SELECT p.product_id AS "productId", p.sku, p.barcode, p.name, c.name AS category, b.name AS brand,
              u.code AS unit, p.current_price AS "currentPrice", p.minimum_stock AS "minimumStock"
       FROM products p JOIN categories c ON c.category_id = p.category_id
       JOIN units_of_measure u ON u.unit_id = p.unit_id LEFT JOIN brands b ON b.brand_id = p.brand_id
       WHERE p.product_id = $1`, [id]);
  }
}
