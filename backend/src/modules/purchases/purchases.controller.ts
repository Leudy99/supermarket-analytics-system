import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PurchasesService } from './purchases.service';
import { ListPurchasesDto } from './purchases.dto';

@ApiTags('purchases')
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly service: PurchasesService) {}
  @Get() findAll(@Query() q: ListPurchasesDto) { return this.service.findAll(q); }
}
