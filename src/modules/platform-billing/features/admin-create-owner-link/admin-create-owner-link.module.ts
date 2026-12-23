import { Module } from '@nestjs/common';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { AdminCreateOwnerLinkController } from './admin-create-owner-link.controller';
import { AdminCreateOwnerLinkHandler } from './admin-create-owner-link.handler';

@Module({
  imports: [LabsDatabaseModule],
  controllers: [AdminCreateOwnerLinkController],
  providers: [AdminCreateOwnerLinkHandler, StaffAccountService],
})
export class AdminCreateOwnerLinkModule {}
