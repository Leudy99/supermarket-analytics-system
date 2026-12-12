import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { BranchesModule } from './modules/branches/branches.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { ProductsModule } from './modules/products/products.module';
import { CustomersModule } from './modules/customers/customers.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { SalesModule } from './modules/sales/sales.module';
import { PurchasesModule } from './modules/purchases/purchases.module';
import { TransfersModule } from './modules/transfers/transfers.module';
import { ReturnsModule } from './modules/returns/returns.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';

@Module({
  imports: [
    DatabaseModule, AuthModule, BranchesModule, CategoriesModule, SuppliersModule, ProductsModule, CustomersModule,
    InventoryModule, SalesModule, PurchasesModule, TransfersModule, ReturnsModule, AnalyticsModule,
  ],
})
export class AppModule {}
