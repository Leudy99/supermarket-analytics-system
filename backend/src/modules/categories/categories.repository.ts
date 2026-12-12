import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly db: DatabaseService) {}
  findAll() {
    return this.db.query(`SELECT c.category_id AS "categoryId", c.name, c.description,
                                 c.parent_category_id AS "parentCategoryId", p.name AS "parentName"
                          FROM categories c LEFT JOIN categories p ON p.category_id = c.parent_category_id
                          WHERE c.is_active ORDER BY c.name`);
  }
}
