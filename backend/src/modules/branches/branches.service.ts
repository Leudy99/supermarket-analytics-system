import { Injectable, NotFoundException } from '@nestjs/common';
import { BranchesRepository } from './branches.repository';

@Injectable()
export class BranchesService {
  constructor(private readonly repo: BranchesRepository) {}
  findAll() { return this.repo.findAll(); }
  async findOne(id: number) {
    const b = await this.repo.findById(id);
    if (!b) throw new NotFoundException(`Sucursal ${id} no existe`);
    return b;
  }
}
