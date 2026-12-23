import type { SexEnum } from 'src/modules/shared/domain/enums/sex.enum';
import type { PatientAge } from '../patient/patient-age';

/** The patient as printed on a report. The age is the age on the day the sample was taken. */
export interface PrintedPatient {
  name: string;
  patientNumber: string;
  sex: SexEnum;
  age: PatientAge | null;
}
