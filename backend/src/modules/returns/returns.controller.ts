import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthUser } from '../auth/auth.types';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReturnsService } from './returns.service';
import { CreateReturnDto, ListReturnsDto } from './returns.dto';

@ApiTags('returns')
@Controller('returns')
export class ReturnsController {
  constructor(private readonly service: ReturnsService) {}
  @Get() findAll(@Query() q: ListReturnsDto) { return this.service.findAll(q); }
  @Get('catalogs') @ApiOperation({ summary: 'Motivos y destinos de devolución' }) catalogs() { return this.service.catalogs(); }
  @Post() @ApiOperation({ summary: 'Registrar devolución (transaccional, con bloqueo de líneas)' })
  create(@Body() dto: CreateReturnDto, @CurrentUser() user: AuthUser) { return this.service.create(dto, user.userId); }
}
