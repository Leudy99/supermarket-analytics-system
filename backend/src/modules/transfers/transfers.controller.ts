import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators';
import { AuthUser } from '../auth/auth.types';
import { Roles } from '../auth/auth.decorators';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { TransfersService } from './transfers.service';
import { CreateTransferDto } from './transfers.dto';

@ApiTags('transfers')
@Roles('MANAGER')
@Controller('transfers')
export class TransfersController {
  constructor(private readonly service: TransfersService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Post() @ApiOperation({ summary: 'Transferir stock entre sucursales (transaccional)' }) create(@Body() dto: CreateTransferDto, @CurrentUser() user: AuthUser) { return this.service.create(dto, user.userId); }
}
