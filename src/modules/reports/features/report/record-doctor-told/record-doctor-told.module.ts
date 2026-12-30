import { Module } from '@nestjs/common';
import { ReportsDatabaseModule } from 'src/modules/reports/infrastructure/database/reports-database.module';
import { RecordDoctorToldController } from './record-doctor-told.controller';
import { RecordDoctorToldHandler } from './record-doctor-told.handler';

@Module({
  imports: [ReportsDatabaseModule],
  controllers: [RecordDoctorToldController],
  providers: [RecordDoctorToldHandler],
})
export class RecordDoctorToldModule {}
