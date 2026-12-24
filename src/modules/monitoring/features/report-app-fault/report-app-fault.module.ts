import { Module } from '@nestjs/common';
import { LabsDatabaseModule } from 'src/modules/labs/infrastructure/database/labs-database.module';
import { SupabaseModule } from 'src/modules/shared/infrastructure/supabase/supabase.module';
import { RecordFaultModule } from '../record-fault/record-fault.module';
import { ReportAppFaultController } from './report-app-fault.controller';

@Module({
  imports: [RecordFaultModule, LabsDatabaseModule, SupabaseModule],
  controllers: [ReportAppFaultController],
})
export class ReportAppFaultModule {}
