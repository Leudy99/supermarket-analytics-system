import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { InventoryRepository } from '../inventory/inventory.repository';
import { CreateTransferDto } from './transfers.dto';

@Injectable()
export class TransfersService {
  constructor(private readonly db: DatabaseService, private readonly inventory: InventoryRepository) {}

  findAll() {
    return this.db.query(
      `SELECT t.transfer_id AS "transferId", t.transferred_at AS "transferredAt", t.status, bs.name AS source, bd.name AS destination,
              (SELECT COUNT(*) FROM stock_transfer_details d WHERE d.transfer_id = t.transfer_id) AS lines,
              (SELECT COALESCE(SUM(quantity), 0) FROM stock_transfer_details d WHERE d.transfer_id = t.transfer_id) AS units, t.notes
       FROM stock_transfers t JOIN branches bs ON bs.branch_id = t.source_branch_id JOIN branches bd ON bd.branch_id = t.destination_branch_id
       ORDER BY t.transferred_at DESC LIMIT 100`);
  }

  /** Salida en origen + entrada en destino, en una sola transacción. */
  create(dto: CreateTransferDto, userId: number) {
    if (dto.sourceBranchId === dto.destinationBranchId) throw new UnprocessableEntityException('Origen y destino deben ser distintos');
    const ids = dto.items.map((i) => i.productId);
    if (new Set(ids).size !== ids.length) throw new UnprocessableEntityException('Producto repetido');
    return this.db.transaction(async (c) => {
      const br = await c.query('SELECT 1 FROM branches WHERE branch_id = ANY($1::bigint[]) AND is_active', [[dto.sourceBranchId, dto.destinationBranchId]]);
      if (br.rowCount !== 2) throw new UnprocessableEntityException('Sucursal inválida');
      if (!(await c.query('SELECT 1 FROM users WHERE user_id = $1 AND is_active', [userId])).rowCount) throw new UnprocessableEntityException('Usuario inválido');
      const products = await this.inventory.lockProducts(c, ids);
      const stock = await this.inventory.stockOnHand(c, dto.sourceBranchId, ids);
      for (const it of dto.items) {
        const p = products.get(it.productId);
        if (!p || !p.active) throw new UnprocessableEntityException(`Producto ${it.productId} inválido`);
        if (!p.fraction && !Number.isInteger(it.quantity)) throw new UnprocessableEntityException(`${p.name} no admite fracciones`);
        if ((stock.get(it.productId) ?? 0) < it.quantity) throw new UnprocessableEntityException(`Stock insuficiente de ${p.name} en origen`);
      }
      const t = await c.query(
        `INSERT INTO stock_transfers (source_branch_id, destination_branch_id, user_id, status, notes) VALUES ($1, $2, $3, 'COMPLETED', $4) RETURNING transfer_id`,
        [dto.sourceBranchId, dto.destinationBranchId, userId, dto.notes ?? null]);
      const transferId = Number(t.rows[0].transfer_id);
      for (const it of dto.items) {
        const d = await c.query('INSERT INTO stock_transfer_details (transfer_id, product_id, quantity) VALUES ($1, $2, $3) RETURNING transfer_detail_id', [transferId, it.productId, it.quantity]);
        const transferDetailId = Number(d.rows[0].transfer_detail_id);
        await this.inventory.insertMovements(c, [
          { branchId: dto.sourceBranchId, productId: it.productId, typeCode: 'TRANSFER_OUT', userId: userId, quantityChange: -it.quantity, transferDetailId, transferDirection: 'OUT' },
          { branchId: dto.destinationBranchId, productId: it.productId, typeCode: 'TRANSFER_IN', userId: userId, quantityChange: it.quantity, transferDetailId, transferDirection: 'IN' },
        ]);
      }
      return { transferId };
    });
  }
}
