import { Injectable } from '@nestjs/common';
import { CustomersRepository } from './customers.repository';
import { ListCustomersDto } from './customers.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly repo: CustomersRepository) {}
  findAll(q: ListCustomersDto) { return this.repo.findPage(q); }
}
