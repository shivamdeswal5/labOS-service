import { Module } from '@nestjs/common';
import { CreateReportModule } from './create-report/create-report.module';
import { GetReportModule } from './get-report/get-report.module';
import { ListReportsModule } from './list-reports/list-reports.module';
import { EnterResultsModule } from './enter-results/enter-results.module';
import { FinalizeReportModule } from './finalize-report/finalize-report.module';
import { AmendReportModule } from './amend-report/amend-report.module';
import { DeleteReportModule } from './delete-report/delete-report.module';
import { GetSharedReportModule } from './get-shared-report/get-shared-report.module';
import { GetReportPdfModule } from './get-report-pdf/get-report-pdf.module';
import { GetSharedReportPdfModule } from './get-shared-report-pdf/get-shared-report-pdf.module';
import { GenerateClinicalRemarksModule } from './generate-clinical-remarks/generate-clinical-remarks.module';
import { GetPatientSmartSummaryModule } from './get-patient-smart-summary/get-patient-smart-summary.module';
import { RecordDoctorToldModule } from './record-doctor-told/record-doctor-told.module';
import { RenewShareLinkModule } from './renew-share-link/renew-share-link.module';

@Module({
  imports: [
    CreateReportModule,
    GetReportModule,
    ListReportsModule,
    EnterResultsModule,
    FinalizeReportModule,
    AmendReportModule,
    RenewShareLinkModule,
    RecordDoctorToldModule,
    DeleteReportModule,
    GetSharedReportModule,
    GetReportPdfModule,
    GetSharedReportPdfModule,
    GenerateClinicalRemarksModule,
    GetPatientSmartSummaryModule,
  ],
  exports: [
    CreateReportModule,
    GetReportModule,
    ListReportsModule,
    EnterResultsModule,
    FinalizeReportModule,
    AmendReportModule,
    DeleteReportModule,
    GetSharedReportModule,
    GetReportPdfModule,
    GetSharedReportPdfModule,
    GenerateClinicalRemarksModule,
    GetPatientSmartSummaryModule,
  ],
})
export class ReportFeatureModule {}
