import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { ListInventoryDto, ListMovementsDto } from './inventory.dto';

@ApiTags('inventory')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  @Get() @ApiOperation({ summary: 'Existencias por producto y sucursal (desde v_branch_inventory)' })
  stock(@Query() q: ListInventoryDto) { return this.service.stock(q); }

  @Get('movements') @ApiOperation({ summary: 'Entradas, salidas, ajustes y transferencias' })
  movements(@Query() q: ListMovementsDto) { return this.service.movements(q); }
}
