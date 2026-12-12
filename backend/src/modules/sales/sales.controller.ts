import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthUser } from '../auth/auth.types';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { CreateSaleDto, ListSalesDto } from './sales.dto';

@ApiTags('sales')
@Controller('sales')
export class SalesController {
  constructor(private readonly service: SalesService) {}

  @Get() @ApiOperation({ summary: 'Listado de ventas con filtros, orden y paginación' })
  findAll(@Query() q: ListSalesDto) { return this.service.findAll(q); }

  @Get('config') @ApiOperation({ summary: 'Tasa de impuesto y métodos de pago para armar una venta' })
  config() { return this.service.config(); }

  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }

  @Post() @ApiOperation({ summary: 'Registrar venta (transaccional; descuenta inventario)' })
  create(@Body() dto: CreateSaleDto, @CurrentUser() user: AuthUser) { return this.service.create(dto, user.userId); }
}
