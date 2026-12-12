import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Where } from '../../common/sql-where';
import { APP_TZ } from '../../common/constants';
import { DateRange } from '../../common/sql-where';
import { CustomerSummaryDto, TopProductsDto } from './analytics.dto';

interface Scope { branchId?: number; categoryId?: number; range: DateRange | null }

/** Ingreso = suma de line_total (con impuesto) de ventas COMPLETED; todas las métricas de venta usan la misma base. */
const SALES_FROM = `FROM sale_details d
  JOIN sales s ON s.sale_id = d.sale_id AND s.status = 'COMPLETED'
  JOIN products p ON p.product_id = d.product_id`;
const LOCAL = (col: string) => `(${col} AT TIME ZONE '${APP_TZ}')`;

@Injectable()
export class AnalyticsRepository {
  constructor(private readonly db: DatabaseService) {}

  private salesWhere(sc: Scope) {
    return new Where().add('s.branch_id = ?', sc.branchId).add('p.category_id = ?', sc.categoryId).range('s.sold_at', sc.range);
  }
  private returnsWhere(sc: Scope) {
    return new Where().raw(`r.status = 'APPROVED'`).add('r.branch_id = ?', sc.branchId).add('p.category_id = ?', sc.categoryId).range('r.returned_at', sc.range);
  }
  private static readonly RETURNS_FROM = `FROM return_details rd
    JOIN returns r ON r.return_id = rd.return_id
    JOIN sale_details sd ON sd.sale_detail_id = rd.sale_detail_id
    JOIN products p ON p.product_id = sd.product_id`;

  async kpis(sc: Scope) {
    const w = this.salesWhere(sc);
    const sales = await this.db.queryOne(
      `SELECT COALESCE(SUM(d.line_total), 0) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount",
              COALESCE(SUM(d.quantity), 0) AS units, COUNT(DISTINCT s.customer_id) AS "activeCustomers"
       ${SALES_FROM} ${w.sql()}`, w.params);
    const rw = this.returnsWhere(sc);
    const ret = await this.db.queryOne(
      `SELECT COALESCE(SUM(rd.refund_amount), 0) AS "returnsAmount", COUNT(DISTINCT r.return_id) AS "returnsCount"
       ${AnalyticsRepository.RETURNS_FROM} ${rw.sql()}`, rw.params);
    const revenue = sales!.revenue, count = sales!.salesCount;
    return {
      revenue, salesCount: count, units: sales!.units, activeCustomers: sales!.activeCustomers,
      averageTicket: count ? Math.round((revenue / count) * 100) / 100 : 0,
      returnsAmount: ret!.returnsAmount, returnsCount: ret!.returnsCount,
      netRevenue: Math.round((revenue - ret!.returnsAmount) * 100) / 100,
      returnRate: revenue ? Math.round((ret!.returnsAmount / revenue) * 10000) / 100 : 0,
    };
  }

  /** Primera y última fecha (día local) con ventas completadas. */
  async dataRange() {
    const r = await this.db.queryOne<{ first: string | null; last: string | null }>(
      `SELECT to_char(MIN(sold_at) AT TIME ZONE 'America/Santo_Domingo', 'YYYY-MM-DD') AS first,
              to_char(MAX(sold_at) AT TIME ZONE 'America/Santo_Domingo', 'YYYY-MM-DD') AS last
       FROM sales WHERE status = 'COMPLETED'`);
    return { first: r?.first ?? null, last: r?.last ?? null };
  }

  async lowStockCount(branchId?: number, categoryId?: number) {
    const w = new Where().add('vi.branch_id = ?', branchId).add('p.category_id = ?', categoryId).raw('p.is_active').raw('vi.quantity_on_hand < p.minimum_stock');
    const r = await this.db.queryOne<{ n: number }>(
      `SELECT COUNT(*) AS n FROM v_branch_inventory vi JOIN products p ON p.product_id = vi.product_id ${w.sql()}`, w.params);
    return r!.n;
  }

  salesByMonth(sc: Scope) {
    const w = this.salesWhere(sc);
    return this.db.query(
      `SELECT EXTRACT(YEAR FROM ${LOCAL('s.sold_at')})::int AS year, EXTRACT(MONTH FROM ${LOCAL('s.sold_at')})::int AS month,
              s.branch_id AS "branchId", b.name AS branch,
              SUM(d.line_total) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount", SUM(d.quantity) AS units
       ${SALES_FROM} JOIN branches b ON b.branch_id = s.branch_id ${w.sql()}
       GROUP BY 1, 2, s.branch_id, b.name ORDER BY 1, 2, s.branch_id`, w.params);
  }

  salesByDay(sc: Scope) {
    const w = this.salesWhere(sc);
    return this.db.query(
      `SELECT to_char(${LOCAL('s.sold_at')}::date, 'YYYY-MM-DD') AS day, SUM(d.line_total) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount"
       ${SALES_FROM} ${w.sql()} GROUP BY 1 ORDER BY 1`, w.params);
  }

  async branchComparison(sc: Scope) {
    const w = this.salesWhere(sc);
    const rows = await this.db.query(
      `SELECT b.branch_id AS "branchId", b.name AS branch, COALESCE(x.revenue, 0) AS revenue, COALESCE(x."salesCount", 0) AS "salesCount",
              COALESCE(x.units, 0) AS units, COALESCE(rt.amount, 0) AS "returnsAmount"
       FROM branches b
       LEFT JOIN (SELECT s.branch_id, SUM(d.line_total) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount", SUM(d.quantity) AS units
                  ${SALES_FROM} ${w.sql()} GROUP BY s.branch_id) x ON x.branch_id = b.branch_id
       LEFT JOIN (SELECT r.branch_id, SUM(rd.refund_amount) AS amount ${AnalyticsRepository.RETURNS_FROM}
                  ${this.returnsWhereShifted(sc, w.params.length)} GROUP BY r.branch_id) rt ON rt.branch_id = b.branch_id
       WHERE b.is_active ORDER BY revenue DESC`, [...w.params, ...this.returnsParams(sc)]);
    const total = rows.reduce((a, r) => a + r.revenue, 0);
    return rows.map((r) => ({
      ...r, share: total ? Math.round((r.revenue / total) * 10000) / 100 : 0,
      averageTicket: r.salesCount ? Math.round((r.revenue / r.salesCount) * 100) / 100 : 0,
    }));
  }
  // Los parámetros del subquery de devoluciones continúan la numeración de los de ventas.
  private returnsParams(sc: Scope): unknown[] { return this.returnsWhere(sc).params; }
  private returnsWhereShifted(sc: Scope, offset: number): string {
    return this.returnsWhere(sc).sql().replace(/\$(\d+)/g, (_, n) => `$${Number(n) + offset}`);
  }

  topProducts(sc: Scope, q: TopProductsDto) {
    const w = this.salesWhere(sc);
    const sort = { revenue: 'revenue', quantity: 'units', name: 'p.name' }[q.sortBy ?? 'revenue'];
    return this.db.query(
      `SELECT p.product_id AS "productId", p.name AS product, c.name AS category, SUM(d.quantity) AS units,
              SUM(d.line_total) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount"
       ${SALES_FROM} JOIN categories c ON c.category_id = p.category_id ${w.sql()}
       GROUP BY p.product_id, p.name, c.name ORDER BY ${sort} ${q.order === 'asc' ? 'ASC' : 'DESC'}, p.product_id LIMIT ${q.limit ?? 10}`, w.params);
  }

  async salesByCategory(sc: Scope) {
    const w = this.salesWhere(sc);
    const rows = await this.db.query(
      `SELECT c.category_id AS "categoryId", c.name AS category, SUM(d.line_total) AS revenue, SUM(d.quantity) AS units,
              COUNT(DISTINCT s.sale_id) AS "salesCount"
       ${SALES_FROM} JOIN categories c ON c.category_id = p.category_id ${w.sql()}
       GROUP BY c.category_id, c.name ORDER BY revenue DESC`, w.params);
    const total = rows.reduce((a, r) => a + r.revenue, 0);
    return rows.map((r) => ({ ...r, share: total ? Math.round((r.revenue / total) * 10000) / 100 : 0 }));
  }

  async paymentMethods(sc: Scope) {
    const w = new Where().raw(`s.status = 'COMPLETED'`).add('s.branch_id = ?', sc.branchId).range('s.sold_at', sc.range);
    const rows = await this.db.query(
      `SELECT pm.code, pm.name AS method, SUM(sp.amount) AS amount, COUNT(*) AS payments
       FROM sale_payments sp JOIN sales s ON s.sale_id = sp.sale_id
       JOIN payment_methods pm ON pm.payment_method_id = sp.payment_method_id ${w.sql()}
       GROUP BY pm.code, pm.name ORDER BY amount DESC`, w.params);
    const total = rows.reduce((a, r) => a + r.amount, 0);
    return rows.map((r) => ({ ...r, share: total ? Math.round((r.amount / total) * 10000) / 100 : 0 }));
  }

  async returns(sc: Scope) {
    const w = this.returnsWhere(sc);
    const from = AnalyticsRepository.RETURNS_FROM;
    const [byReason, byProduct, byBranch, byDisposition, byMonth] = await Promise.all([
      this.db.query(`SELECT rr.name AS reason, COUNT(*) AS lines, SUM(rd.quantity) AS units, SUM(rd.refund_amount) AS amount
                     ${from} JOIN return_reasons rr ON rr.return_reason_id = rd.return_reason_id ${w.sql()} GROUP BY rr.name ORDER BY amount DESC`, w.params),
      this.db.query(`SELECT p.product_id AS "productId", p.name AS product, SUM(rd.quantity) AS units, SUM(rd.refund_amount) AS amount
                     ${from} ${w.sql()} GROUP BY p.product_id, p.name ORDER BY amount DESC LIMIT 10`, w.params),
      this.db.query(`SELECT b.name AS branch, COUNT(DISTINCT r.return_id) AS returns, SUM(rd.refund_amount) AS amount
                     ${from} JOIN branches b ON b.branch_id = r.branch_id ${w.sql()} GROUP BY b.name ORDER BY amount DESC`, w.params),
      this.db.query(`SELECT dp.name AS disposition, dp.restock_allowed AS "restockAllowed", SUM(rd.quantity) AS units, SUM(rd.refund_amount) AS amount
                     ${from} JOIN return_dispositions dp ON dp.return_disposition_id = rd.return_disposition_id ${w.sql()}
                     GROUP BY dp.name, dp.restock_allowed ORDER BY amount DESC`, w.params),
      this.db.query(`SELECT EXTRACT(YEAR FROM ${LOCAL('r.returned_at')})::int AS year, EXTRACT(MONTH FROM ${LOCAL('r.returned_at')})::int AS month,
                            COUNT(DISTINCT r.return_id) AS returns, SUM(rd.refund_amount) AS amount
                     ${from} ${w.sql()} GROUP BY 1, 2 ORDER BY 1, 2`, w.params),
    ]);
    return { byReason, byProduct, byBranch, byDisposition, byMonth };
  }

  async customerSummary(sc: Scope, q: CustomerSummaryDto) {
    const w = this.salesWhere(sc).raw('s.customer_id IS NOT NULL');
    const sort = { spent: 'spent', visits: 'visits', average: 'average', name: 'name' }[q.sortBy ?? 'spent'];
    const base = `SELECT s.customer_id, SUM(d.line_total) AS spent, COUNT(DISTINCT s.sale_id) AS visits, MAX(s.sold_at) AS last_purchase
                  ${SALES_FROM} ${w.sql()} GROUP BY s.customer_id`;
    const [top, segments, split] = await Promise.all([
      this.db.query(
        `SELECT c.customer_id AS "customerId", c.customer_code AS "customerCode", c.first_name || ' ' || c.last_name AS name,
                t.spent, t.visits, ROUND(t.spent / t.visits, 2) AS average, t.last_purchase AS "lastPurchase"
         FROM (${base}) t JOIN customers c ON c.customer_id = t.customer_id
         ORDER BY ${sort} ${q.order === 'asc' ? 'ASC' : 'DESC'}, c.customer_id LIMIT ${q.limit ?? 20}`, w.params),
      this.db.query(
        `SELECT CASE WHEN visits >= 10 THEN '10 o más' WHEN visits >= 5 THEN '5 a 9' WHEN visits >= 2 THEN '2 a 4' ELSE '1 visita' END AS segment,
                COUNT(*) AS customers, SUM(spent) AS spent
         FROM (${base}) t GROUP BY 1 ORDER BY MIN(visits)`, w.params),
      this.db.query(
        `SELECT (s.customer_id IS NOT NULL) AS registered, SUM(d.line_total) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount"
         ${SALES_FROM} ${this.salesWhere(sc).sql()} GROUP BY 1`, this.salesWhere(sc).params),
    ]);
    return { top, segments, split };
  }

  /** Ventas por día de la semana (1 = lunes) y por hora, en hora local. */
  async salesPatterns(sc: Scope) {
    const w = this.salesWhere(sc);
    const [weekday, hour] = await Promise.all([
      this.db.query(
        `SELECT EXTRACT(ISODOW FROM ${LOCAL('s.sold_at')})::int AS day, SUM(d.line_total) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount"
         ${SALES_FROM} ${w.sql()} GROUP BY 1 ORDER BY 1`, w.params),
      this.db.query(
        `SELECT EXTRACT(HOUR FROM ${LOCAL('s.sold_at')})::int AS hour, SUM(d.line_total) AS revenue, COUNT(DISTINCT s.sale_id) AS "salesCount"
         ${SALES_FROM} ${w.sql()} GROUP BY 1 ORDER BY 1`, w.params),
    ]);
    return { weekday, hour };
  }

  lowStockItems(branchId?: number, categoryId?: number, limit = 10) {
    const w = new Where().add('vi.branch_id = ?', branchId).add('p.category_id = ?', categoryId).raw('p.is_active').raw('vi.quantity_on_hand < p.minimum_stock');
    return this.db.query(
      `SELECT p.name AS product, b.name AS branch, c.name AS category, vi.quantity_on_hand AS quantity, p.minimum_stock AS minimum,
              ROUND(vi.quantity_on_hand / NULLIF(p.minimum_stock, 0), 2) AS coverage
       FROM v_branch_inventory vi JOIN products p ON p.product_id = vi.product_id
       JOIN branches b ON b.branch_id = vi.branch_id JOIN categories c ON c.category_id = p.category_id ${w.sql()}
       ORDER BY coverage ASC, p.name LIMIT ${Math.min(limit, 50)}`, w.params);
  }

  /** Existencias (estado actual) y movimientos del período, listos para graficar. */
  async inventoryOverview(sc: Scope) {
    const iw = new Where().add('vi.branch_id = ?', sc.branchId).add('p.category_id = ?', sc.categoryId).raw('p.is_active');
    const from = `FROM v_branch_inventory vi JOIN products p ON p.product_id = vi.product_id JOIN branches b ON b.branch_id = vi.branch_id
                  JOIN categories c ON c.category_id = p.category_id`;
    const mw = new Where().add('im.branch_id = ?', sc.branchId).add('p.category_id = ?', sc.categoryId).range('im.occurred_at', sc.range);
    const mfrom = `FROM inventory_movements im JOIN movement_types mt ON mt.movement_type_id = im.movement_type_id JOIN products p ON p.product_id = im.product_id`;
    const [byCategory, byBranch, byType, byMonth] = await Promise.all([
      this.db.query(
        `SELECT c.name AS category, COUNT(*) FILTER (WHERE vi.quantity_on_hand >= p.minimum_stock) AS ok,
                COUNT(*) FILTER (WHERE vi.quantity_on_hand < p.minimum_stock) AS low, SUM(vi.quantity_on_hand * p.current_price) AS value
         ${from} ${iw.sql()} GROUP BY c.name ORDER BY value DESC`, iw.params),
      this.db.query(
        `SELECT b.name AS branch, SUM(vi.quantity_on_hand * p.current_price) AS value,
                COUNT(*) FILTER (WHERE vi.quantity_on_hand < p.minimum_stock) AS low
         ${from} ${iw.sql()} GROUP BY b.name ORDER BY value DESC`, iw.params),
      this.db.query(
        `SELECT mt.name AS type, mt.direction, SUM(ABS(im.quantity_change)) AS units, COUNT(*) AS movements
         ${mfrom} ${mw.sql()} GROUP BY mt.name, mt.direction ORDER BY units DESC`, mw.params),
      this.db.query(
        `SELECT EXTRACT(YEAR FROM ${LOCAL('im.occurred_at')})::int AS year, EXTRACT(MONTH FROM ${LOCAL('im.occurred_at')})::int AS month,
                SUM(im.quantity_change) FILTER (WHERE im.quantity_change > 0) AS "in",
                -SUM(im.quantity_change) FILTER (WHERE im.quantity_change < 0) AS "out"
         ${mfrom} ${mw.sql()} GROUP BY 1, 2 ORDER BY 1, 2`, mw.params),
    ]);
    return { byCategory, byBranch, byType, byMonth };
  }
}
