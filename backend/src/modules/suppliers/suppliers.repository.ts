import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class SuppliersRepository {
  constructor(private readonly db: DatabaseService) {}
  findAll() {
    return this.db.query(`SELECT supplier_id AS "supplierId", tax_identifier AS "taxIdentifier", name,
                                 contact_name AS "contactName", phone, email, is_active AS "isActive"
                          FROM suppliers ORDER BY name`);
  }
}
