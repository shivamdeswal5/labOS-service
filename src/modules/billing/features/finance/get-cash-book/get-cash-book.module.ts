import { Module } from '@nestjs/common';
import { BillingDatabaseModule } from 'src/modules/billing/infrastructure/database/billing-database.module';
import { GetCashBookController } from './get-cash-book.controller';
import { GetCashBookHandler } from './get-cash-book.handler';

@Module({
  imports: [BillingDatabaseModule],
  controllers: [GetCashBookController],
  providers: [GetCashBookHandler],
  exports: [GetCashBookHandler],
})
export class GetCashBookModule {}
