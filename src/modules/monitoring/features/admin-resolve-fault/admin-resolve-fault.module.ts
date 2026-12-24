import { Module } from '@nestjs/common';
import { MonitoringDatabaseModule } from '../../infrastructure/database/monitoring-database.module';
import { AdminResolveFaultController } from './admin-resolve-fault.controller';

@Module({ imports: [MonitoringDatabaseModule], controllers: [AdminResolveFaultController] })
export class AdminResolveFaultModule {}
