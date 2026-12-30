import { Module } from '@nestjs/common';
import { CreatePatientModule } from './create-patient/create-patient.module';
import { GetPatientModule } from './get-patient/get-patient.module';
import { ListPatientReportsModule } from './list-patient-reports/list-patient-reports.module';
import { ListPatientsModule } from './list-patients/list-patients.module';
import { UpdatePatientModule } from './update-patient/update-patient.module';

@Module({
  imports: [CreatePatientModule, GetPatientModule, ListPatientReportsModule, ListPatientsModule, UpdatePatientModule],
  exports: [CreatePatientModule, GetPatientModule, ListPatientReportsModule, ListPatientsModule, UpdatePatientModule],
})
export class PatientFeatureModule {}
