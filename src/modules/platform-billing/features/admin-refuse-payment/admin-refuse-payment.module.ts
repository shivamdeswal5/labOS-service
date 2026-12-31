import { Module } from '@nestjs/common';
import { PlatformBillingDatabaseModule } from '../../infrastructure/database/platform-billing-database.module';
import { AdminRefusePaymentController } from './admin-refuse-payment.controller';
import { AdminRefusePaymentHandler } from './admin-refuse-payment.handler';

@Module({
  imports: [PlatformBillingDatabaseModule],
  controllers: [AdminRefusePaymentController],
  providers: [AdminRefusePaymentHandler],
})
export class AdminRefusePaymentModule {}
