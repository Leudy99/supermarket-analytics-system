import { Injectable } from '@nestjs/common';
import { InventoryRepository } from './inventory.repository';
import { ListInventoryDto, ListMovementsDto } from './inventory.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly repo: InventoryRepository) {}
  stock(q: ListInventoryDto) { return this.repo.findStock(q); }
  movements(q: ListMovementsDto) { return this.repo.findMovements(q); }
}
