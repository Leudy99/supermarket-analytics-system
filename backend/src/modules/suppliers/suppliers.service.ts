import { Injectable } from '@nestjs/common';
import { SuppliersRepository } from './suppliers.repository';

@Injectable()
export class SuppliersService {
  constructor(private readonly repo: SuppliersRepository) {}
  findAll() { return this.repo.findAll(); }
}
