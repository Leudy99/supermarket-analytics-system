import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { PeriodFilterDto } from '../../common/filters.dto';
import { CustomerSummaryDto, TopProductsDto } from './analytics.dto';

@ApiTags('analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly service: AnalyticsService) {}

  @Get('data-range') @ApiOperation({ summary: 'Primera y última fecha con ventas (para avisar de períodos incompletos)' })
  dataRange() { return this.service.dataRange(); }

  @Get('summary') @ApiOperation({ summary: 'KPIs del período y variación contra el período anterior' })
  summary(@Query() f: PeriodFilterDto) { return this.service.summary(f); }

  @Get('sales-by-month') @ApiOperation({ summary: 'Ventas por mes y sucursal (omitir year = todos los años, útil para comparar años)' })
  salesByMonth(@Query() f: PeriodFilterDto) { return this.service.salesByMonth(f); }

  @Get('sales-by-day') salesByDay(@Query() f: PeriodFilterDto) { return this.service.salesByDay(f); }

  @Get('branch-comparison') @ApiOperation({ summary: 'Comparación entre sucursales en un período' })
  branchComparison(@Query() f: PeriodFilterDto) { return this.service.branchComparison(f); }

  @Get('top-products') topProducts(@Query() f: TopProductsDto) { return this.service.topProducts(f); }
  @Get('sales-by-category') salesByCategory(@Query() f: PeriodFilterDto) { return this.service.salesByCategory(f); }
  @Get('payment-methods') paymentMethods(@Query() f: PeriodFilterDto) { return this.service.paymentMethods(f); }
  @Get('returns') returns(@Query() f: PeriodFilterDto) { return this.service.returns(f); }
  @Get('customer-summary') customerSummary(@Query() f: CustomerSummaryDto) { return this.service.customerSummary(f); }
  @Get('sales-patterns') @ApiOperation({ summary: 'Ventas por día de la semana y por hora' })
  salesPatterns(@Query() f: PeriodFilterDto) { return this.service.salesPatterns(f); }
  @Get('inventory-overview') @ApiOperation({ summary: 'Existencias por categoría/sucursal y movimientos por tipo y mes' })
  inventoryOverview(@Query() f: PeriodFilterDto) { return this.service.inventoryOverview(f); }
  @Get('low-stock') lowStock(@Query() f: PeriodFilterDto) { return this.service.lowStock(f); }
}
