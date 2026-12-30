import { Module } from '@nestjs/common';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { UpdateMemberController } from './update-member.controller';
import { UpdateMemberHandler } from './update-member.handler';

@Module({
  imports: [LabsDatabaseModule],
  controllers: [UpdateMemberController],
  providers: [UpdateMemberHandler, StaffAccountService],
})
export class UpdateMemberModule {}
