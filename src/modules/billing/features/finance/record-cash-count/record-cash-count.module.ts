import { Module } from '@nestjs/common';
import { BillingDatabaseModule } from 'src/modules/billing/infrastructure/database/billing-database.module';
import { RecordCashCountController } from './record-cash-count.controller';
import { RecordCashCountHandler } from './record-cash-count.handler';

@Module({
  imports: [BillingDatabaseModule],
  controllers: [RecordCashCountController],
  providers: [RecordCashCountHandler],
  exports: [RecordCashCountHandler],
})
export class RecordCashCountModule {}
