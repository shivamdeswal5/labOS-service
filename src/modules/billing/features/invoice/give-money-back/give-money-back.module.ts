import { Module } from '@nestjs/common';
import { BillingDatabaseModule } from 'src/modules/billing/infrastructure/database/billing-database.module';
import { GiveMoneyBackController } from './give-money-back.controller';
import { GiveMoneyBackHandler } from './give-money-back.handler';

@Module({
  imports: [BillingDatabaseModule],
  controllers: [GiveMoneyBackController],
  providers: [GiveMoneyBackHandler],
  exports: [GiveMoneyBackHandler],
})
export class GiveMoneyBackModule {}
