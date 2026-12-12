import { Injectable } from '@nestjs/common';
import { ReturnsRepository } from './returns.repository';
import { ListReturnsDto } from './returns.dto';

@Injectable()
export class ReturnsService {
  constructor(private readonly repo: ReturnsRepository) {}
  findAll(q: ListReturnsDto) { return this.repo.findPage(q); }
}
