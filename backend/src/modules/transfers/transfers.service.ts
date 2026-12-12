import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class TransfersService {
  constructor(private readonly db: DatabaseService) {}

  findAll() {
    return this.db.query(
      `SELECT t.transfer_id AS "transferId", t.transferred_at AS "transferredAt", t.status, bs.name AS source, bd.name AS destination,
              (SELECT COUNT(*) FROM stock_transfer_details d WHERE d.transfer_id = t.transfer_id) AS lines,
              (SELECT COALESCE(SUM(quantity), 0) FROM stock_transfer_details d WHERE d.transfer_id = t.transfer_id) AS units, t.notes
       FROM stock_transfers t JOIN branches bs ON bs.branch_id = t.source_branch_id JOIN branches bd ON bd.branch_id = t.destination_branch_id
       ORDER BY t.transferred_at DESC LIMIT 100`);
  }
}
