import { Injectable } from '@nestjs/common';
import { AnalyticsRepository } from './analytics.repository';
import { PeriodFilterDto, previousRange, toRange } from '../../common/filters.dto';
import { CustomerSummaryDto, TopProductsDto } from './analytics.dto';

const scope = (f: PeriodFilterDto) => ({ branchId: f.branchId, categoryId: f.categoryId, range: toRange(f) });
const delta = (cur: number, prev: number) => (prev ? Math.round(((cur - prev) / prev) * 10000) / 100 : null);

@Injectable()
export class AnalyticsService {
  constructor(private readonly repo: AnalyticsRepository) {}

  async summary(f: PeriodFilterDto) {
    const current = await this.repo.kpis(scope(f));
    const prevRange = previousRange(f);
    const previous = prevRange ? await this.repo.kpis({ ...scope(f), range: prevRange }) : null;
    return {
      current, previous, lowStockCount: await this.repo.lowStockCount(f.branchId, f.categoryId),
      change: previous && {
        revenue: delta(current.revenue, previous.revenue), salesCount: delta(current.salesCount, previous.salesCount),
        averageTicket: delta(current.averageTicket, previous.averageTicket), units: delta(current.units, previous.units),
        returnsAmount: delta(current.returnsAmount, previous.returnsAmount),
      },
    };
  }
  salesByMonth(f: PeriodFilterDto) { return this.repo.salesByMonth(scope(f)); }
  salesByDay(f: PeriodFilterDto) { return this.repo.salesByDay(scope(f)); }
  branchComparison(f: PeriodFilterDto) { return this.repo.branchComparison(scope(f)); }
  topProducts(f: TopProductsDto) { return this.repo.topProducts(scope(f), f); }
  salesByCategory(f: PeriodFilterDto) { return this.repo.salesByCategory(scope(f)); }
  paymentMethods(f: PeriodFilterDto) { return this.repo.paymentMethods(scope(f)); }
  returns(f: PeriodFilterDto) { return this.repo.returns(scope(f)); }
  customerSummary(f: CustomerSummaryDto) { return this.repo.customerSummary(scope(f), f); }
  salesPatterns(f: PeriodFilterDto) { return this.repo.salesPatterns(scope(f)); }
  inventoryOverview(f: PeriodFilterDto) { return this.repo.inventoryOverview(scope(f)); }
  dataRange() { return this.repo.dataRange(); }
  lowStock(f: PeriodFilterDto) { return this.repo.lowStockItems(f.branchId, f.categoryId, 10); }

}
