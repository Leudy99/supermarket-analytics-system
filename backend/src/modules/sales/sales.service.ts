import { Injectable, NotFoundException } from '@nestjs/common';
import { SalesRepository } from './sales.repository';
import { ListSalesDto } from './sales.dto';

@Injectable()
export class SalesService {
  constructor(private readonly repo: SalesRepository) {}

  findAll(q: ListSalesDto) { return this.repo.findPage(q); }

  async findOne(id: number) {
    const s = await this.repo.findDetail(id);
    if (!s) throw new NotFoundException(`Venta ${id} no existe`);
    return s;
  }
}
