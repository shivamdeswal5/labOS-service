import { Module } from '@nestjs/common';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { UpdateMemberRegistrationController } from './update-member-registration.controller';
import { UpdateMemberRegistrationHandler } from './update-member-registration.handler';

@Module({
  imports: [LabsDatabaseModule],
  controllers: [UpdateMemberRegistrationController],
  providers: [UpdateMemberRegistrationHandler],
})
export class UpdateMemberRegistrationModule {}
