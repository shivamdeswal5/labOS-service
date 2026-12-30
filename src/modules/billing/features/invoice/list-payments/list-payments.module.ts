import { Module } from '@nestjs/common';
import { BillingDatabaseModule } from 'src/modules/billing/infrastructure/database/billing-database.module';
import { ListPaymentsController } from './list-payments.controller';
import { ListPaymentsHandler } from './list-payments.handler';

@Module({
  imports: [BillingDatabaseModule],
  controllers: [ListPaymentsController],
  providers: [ListPaymentsHandler],
  exports: [ListPaymentsHandler],
})
export class ListPaymentsModule {}
