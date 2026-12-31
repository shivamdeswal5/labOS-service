import { Module } from '@nestjs/common';
import { PlatformBillingDatabaseModule } from '../../infrastructure/database/platform-billing-database.module';
import { AdminGetTenantHistoryController } from './admin-get-tenant-history.controller';

@Module({ imports: [PlatformBillingDatabaseModule], controllers: [AdminGetTenantHistoryController] })
export class AdminGetTenantHistoryModule {}
