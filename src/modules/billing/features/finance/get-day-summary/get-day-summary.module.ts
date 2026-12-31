import { Module } from '@nestjs/common';
import { BillingDatabaseModule } from 'src/modules/billing/infrastructure/database/billing-database.module';
import { GetDaySummaryController } from './get-day-summary.controller';

@Module({
  imports: [BillingDatabaseModule],
  controllers: [GetDaySummaryController],
})
export class GetDaySummaryModule {}
