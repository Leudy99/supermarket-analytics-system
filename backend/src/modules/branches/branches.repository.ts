import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class BranchesRepository {
  constructor(private readonly db: DatabaseService) {}
  findAll() {
    return this.db.query(`SELECT branch_id AS "branchId", code, name, address, phone, is_active AS "isActive"
                          FROM branches ORDER BY branch_id`);
  }
  findById(id: number) {
    return this.db.queryOne(`SELECT branch_id AS "branchId", code, name, address, phone, is_active AS "isActive"
                             FROM branches WHERE branch_id = $1`, [id]);
  }
}
