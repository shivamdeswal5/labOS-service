import { Module } from '@nestjs/common';
import { FaultAlertService } from '../../infrastructure/alerts/fault-alert.service';
import { MonitoringDatabaseModule } from '../../infrastructure/database/monitoring-database.module';
import { RecordFaultHandler } from './record-fault.handler';

@Module({
  imports: [MonitoringDatabaseModule],
  providers: [RecordFaultHandler, FaultAlertService],
  exports: [RecordFaultHandler],
})
export class RecordFaultModule {}
