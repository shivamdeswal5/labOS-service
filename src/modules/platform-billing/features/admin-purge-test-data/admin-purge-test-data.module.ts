import { Module } from '@nestjs/common';
import { AdminPurgeTestDataController } from './admin-purge-test-data.controller';
import { AdminPurgeTestDataHandler } from './admin-purge-test-data.handler';

import { PlatformBillingDatabaseModule } from '../../infrastructure/database/platform-billing-database.module';

@Module({
  imports: [PlatformBillingDatabaseModule],
  controllers: [AdminPurgeTestDataController],
  providers: [AdminPurgeTestDataHandler],
  exports: [AdminPurgeTestDataHandler],
})
export class AdminPurgeTestDataModule {}
