import { Module } from '@nestjs/common';
import { MonitoringDatabaseModule } from '../../infrastructure/database/monitoring-database.module';
import { AdminListFaultsController } from './admin-list-faults.controller';

@Module({ imports: [MonitoringDatabaseModule], controllers: [AdminListFaultsController] })
export class AdminListFaultsModule {}
