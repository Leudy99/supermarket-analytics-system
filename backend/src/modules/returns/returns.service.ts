import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { InventoryRepository } from '../inventory/inventory.repository';
import { ReturnsRepository } from './returns.repository';
import { CreateReturnDto, ListReturnsDto } from './returns.dto';

const r2 = (n: number) => Math.round(n * 100) / 100;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

@Injectable()
export class ReturnsService {
  constructor(private readonly db: DatabaseService, private readonly repo: ReturnsRepository, private readonly inventory: InventoryRepository) {}

  findAll(q: ListReturnsDto) { return this.repo.findPage(q); }
  catalogs() { return this.repo.catalogs(); }

  async create(dto: CreateReturnDto, userId: number) {
    const detailIds = dto.items.map((i) => i.saleDetailId);
    if (new Set(detailIds).size !== detailIds.length) throw new UnprocessableEntityException('Línea de venta repetida');

    return this.db.transaction(async (c) => {
      const sale = await c.query(`SELECT sale_id, branch_id, status, total FROM sales WHERE sale_id = $1`, [dto.saleId]);
      if (!sale.rows[0] || sale.rows[0].status !== 'COMPLETED') throw new UnprocessableEntityException('La venta no existe o no está completada');
      if (!(await c.query('SELECT 1 FROM users WHERE user_id = $1 AND is_active', [userId])).rowCount)
        throw new UnprocessableEntityException('Usuario inexistente o inactivo');

      // Bloqueo de las líneas: evita devoluciones concurrentes que excedan lo vendido
      const lines = await c.query(
        `SELECT sd.sale_detail_id, sd.product_id, sd.quantity, sd.line_total,
                COALESCE((SELECT SUM(rd.quantity) FROM return_details rd JOIN returns r ON r.return_id = rd.return_id
                          WHERE rd.sale_detail_id = sd.sale_detail_id AND r.status = 'APPROVED'), 0) AS returned
         FROM sale_details sd WHERE sd.sale_id = $1 AND sd.sale_detail_id = ANY($2::bigint[])
         ORDER BY sd.sale_detail_id FOR UPDATE OF sd`, [dto.saleId, detailIds]);
      if (lines.rowCount !== detailIds.length) throw new UnprocessableEntityException('Alguna línea no pertenece a la venta');
      const byId = new Map(lines.rows.map((l) => [Number(l.sale_detail_id), l]));

      const disp = await c.query('SELECT return_disposition_id, restock_allowed FROM return_dispositions WHERE return_disposition_id = ANY($1::bigint[])', [dto.items.map((i) => i.dispositionId)]);
      const restock = new Map(disp.rows.map((d) => [Number(d.return_disposition_id), d.restock_allowed as boolean]));
      const reasons = await c.query('SELECT return_reason_id FROM return_reasons WHERE return_reason_id = ANY($1::bigint[]) AND is_active', [dto.items.map((i) => i.reasonId)]);
      if (reasons.rowCount !== new Set(dto.items.map((i) => i.reasonId)).size) throw new UnprocessableEntityException('Motivo de devolución inválido');

      const priced = dto.items.map((it) => {
        const l = byId.get(it.saleDetailId)!;
        if (!restock.has(it.dispositionId)) throw new UnprocessableEntityException('Destino de devolución inválido');
        const available = r3(Number(l.quantity) - Number(l.returned));
        if (it.quantity > available) throw new UnprocessableEntityException(`Línea ${it.saleDetailId}: solo se pueden devolver ${available}`);
        return { ...it, productId: Number(l.product_id), refund: r2((Number(l.line_total) * it.quantity) / Number(l.quantity)) };
      });
      const totalRefund = r2(priced.reduce((a, p) => a + p.refund, 0));

      const prior = await c.query(`SELECT COALESCE(SUM(rd.refund_amount), 0) AS v FROM return_details rd JOIN returns r ON r.return_id = rd.return_id WHERE r.original_sale_id = $1 AND r.status = 'APPROVED'`, [dto.saleId]);
      if (r2(Number(prior.rows[0].v) + totalRefund) > Number(sale.rows[0].total))
        throw new UnprocessableEntityException('El reembolso supera el saldo reembolsable de la venta');
      if (r2(dto.refunds.reduce((a, p) => a + p.amount, 0)) !== totalRefund)
        throw new UnprocessableEntityException(`Los pagos del reembolso deben sumar ${totalRefund}`);

      const branchId = Number(sale.rows[0].branch_id);
      const ret = await c.query(
        `INSERT INTO returns (original_sale_id, branch_id, user_id, status, notes) VALUES ($1, $2, $3, 'APPROVED', $4) RETURNING return_id`,
        [dto.saleId, branchId, userId, dto.notes ?? null]);
      const returnId = Number(ret.rows[0].return_id);
      for (const p of priced) {
        const d = await c.query(
          `INSERT INTO return_details (return_id, sale_detail_id, return_reason_id, return_disposition_id, quantity, refund_amount)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING return_detail_id`,
          [returnId, p.saleDetailId, p.reasonId, p.dispositionId, p.quantity, p.refund]);
        if (restock.get(p.dispositionId)) // solo destinos con restock_allowed reingresan al inventario
          await this.inventory.insertMovements(c, [{ branchId, productId: p.productId, typeCode: 'RETURN_IN', userId: userId, quantityChange: p.quantity, returnDetailId: Number(d.rows[0].return_detail_id) }]);
      }
      for (const r of dto.refunds)
        await c.query('INSERT INTO return_payments (return_id, payment_method_id, amount) VALUES ($1, $2, $3)', [returnId, r.paymentMethodId, r.amount]);
      return { returnId, refundTotal: totalRefund };
    });
  }
}
