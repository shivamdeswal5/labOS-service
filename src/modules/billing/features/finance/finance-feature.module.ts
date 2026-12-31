import { Module } from '@nestjs/common';
import { GetFinancialSummaryModule } from './get-financial-summary/get-financial-summary.module';
import { GetCashBookModule } from './get-cash-book/get-cash-book.module';
import { GetDaySummaryModule } from './get-day-summary/get-day-summary.module';
import { RecordCashCountModule } from './record-cash-count/record-cash-count.module';

@Module({
  imports: [GetDaySummaryModule, GetFinancialSummaryModule, GetCashBookModule, RecordCashCountModule],
  exports: [GetFinancialSummaryModule, GetCashBookModule, RecordCashCountModule],
})
export class FinanceFeatureModule {}
