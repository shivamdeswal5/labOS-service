import { Module } from '@nestjs/common';
import { AdminListFaultsModule } from './features/admin-list-faults/admin-list-faults.module';
import { AdminResolveFaultModule } from './features/admin-resolve-fault/admin-resolve-fault.module';
import { RecordFaultModule } from './features/record-fault/record-fault.module';
import { ReportAppFaultModule } from './features/report-app-fault/report-app-fault.module';

@Module({ imports: [RecordFaultModule, ReportAppFaultModule, AdminListFaultsModule, AdminResolveFaultModule] })
export class MonitoringModule {}
