import { Module } from '@nestjs/common';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { CreateInviteLinkController } from './create-invite-link.controller';
import { CreateInviteLinkHandler } from './create-invite-link.handler';

@Module({
  imports: [LabsDatabaseModule],
  controllers: [CreateInviteLinkController],
  providers: [CreateInviteLinkHandler, StaffAccountService],
})
export class CreateInviteLinkModule {}
