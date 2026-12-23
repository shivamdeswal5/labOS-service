import { Module } from '@nestjs/common';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { ReferralsDatabaseModule } from 'src/modules/referrals/infrastructure/database/referrals-database.module';
import { ReportsDatabaseModule } from 'src/modules/reports/infrastructure/database/reports-database.module';
import { GetSharedReportController } from './get-shared-report.controller';
import { GetSharedReportHandler } from './get-shared-report.handler';

@Module({
  imports: [ReportsDatabaseModule, LabsDatabaseModule, ReferralsDatabaseModule],
  controllers: [GetSharedReportController],
  providers: [GetSharedReportHandler],
  exports: [GetSharedReportHandler],
})
export class GetSharedReportModule {}
