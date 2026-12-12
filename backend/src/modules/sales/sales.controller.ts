import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { ListSalesDto } from './sales.dto';

@ApiTags('sales')
@Controller('sales')
export class SalesController {
  constructor(private readonly service: SalesService) {}

  @Get() @ApiOperation({ summary: 'Listado de ventas con filtros, orden y paginación' })
  findAll(@Query() q: ListSalesDto) { return this.service.findAll(q); }

  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }
}
