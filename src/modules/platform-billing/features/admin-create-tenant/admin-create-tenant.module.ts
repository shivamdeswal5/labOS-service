import { Module } from '@nestjs/common';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { PlatformBillingDatabaseModule } from '../../infrastructure/database/platform-billing-database.module';
import { AdminManualActivationModule } from '../admin-manual-activation/admin-manual-activation.module';
import { AdminCreateTenantController } from './admin-create-tenant.controller';
import { AdminCreateTenantHandler } from './admin-create-tenant.handler';

@Module({
  imports: [
    LabsDatabaseModule,
    PlatformBillingDatabaseModule,
    AdminManualActivationModule,
  ],
  controllers: [AdminCreateTenantController],
  providers: [AdminCreateTenantHandler, StaffAccountService],
  exports: [AdminCreateTenantHandler],
})
export class AdminCreateTenantModule {}
