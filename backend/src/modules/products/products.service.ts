import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductsRepository } from './products.repository';
import { ListProductsDto } from './products.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly repo: ProductsRepository) {}
  findAll(q: ListProductsDto) { return this.repo.findPage(q); }
  async findOne(id: number) {
    const p = await this.repo.findById(id);
    if (!p) throw new NotFoundException(`Producto ${id} no existe`);
    return p;
  }
}
