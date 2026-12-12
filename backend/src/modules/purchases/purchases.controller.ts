import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthUser } from '../auth/auth.types';
import { Roles } from '../auth/auth.decorators';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto, ListPurchasesDto } from './purchases.dto';

@ApiTags('purchases')
@Roles('MANAGER')
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly service: PurchasesService) {}
  @Get() findAll(@Query() q: ListPurchasesDto) { return this.service.findAll(q); }
  @Post() @ApiOperation({ summary: 'Registrar compra recibida (transaccional)' }) create(@Body() dto: CreatePurchaseDto, @CurrentUser() user: AuthUser) { return this.service.create(dto, user.userId); }
}
