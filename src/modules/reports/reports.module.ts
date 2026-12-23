import { Module } from '@nestjs/common';
import { ReportsDatabaseModule } from './infrastructure/database/reports-database.module';
import { PatientFeatureModule } from './features/patient/patient-feature.module';
import { ReportFeatureModule } from './features/report/report-feature.module';

@Module({
  imports: [
    ReportsDatabaseModule,
    PatientFeatureModule,
    ReportFeatureModule,
  ],
  exports: [
    ReportsDatabaseModule,
    PatientFeatureModule,
    ReportFeatureModule,
  ],
})
export class ReportsModule {}
