import { Controller, Get } from '@nestjs/common';
import { Roles } from '../auth/auth.decorators';
import { ApiTags } from '@nestjs/swagger';
import { SuppliersService } from './suppliers.service';

@ApiTags('suppliers')
@Roles('MANAGER')
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly service: SuppliersService) {}
  @Get() findAll() { return this.service.findAll(); }
}
