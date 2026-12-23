import { Module } from '@nestjs/common';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { AddMemberController } from './add-member.controller';
import { AddMemberHandler } from './add-member.handler';
import { StaffAccountService } from 'src/modules/labs/infrastructure/auth/staff-account.service';

@Module({
  imports: [LabsDatabaseModule],
  controllers: [AddMemberController],
  providers: [AddMemberHandler, StaffAccountService],
})
export class AddMemberModule {}
