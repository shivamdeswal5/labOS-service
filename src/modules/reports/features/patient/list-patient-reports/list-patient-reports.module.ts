import { Module } from '@nestjs/common';
import { BillingDatabaseModule } from 'src/modules/billing/infrastructure/database/billing-database.module';
import { ReportsDatabaseModule } from 'src/modules/reports/infrastructure/database/reports-database.module';
import { ListPatientReportsController } from './list-patient-reports.controller';
import { ListPatientReportsHandler } from './list-patient-reports.handler';

@Module({
  imports: [ReportsDatabaseModule, BillingDatabaseModule],
  controllers: [ListPatientReportsController],
  providers: [ListPatientReportsHandler],
})
export class ListPatientReportsModule {}
