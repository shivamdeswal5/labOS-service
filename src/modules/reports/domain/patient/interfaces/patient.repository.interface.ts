import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { Patient } from '../patient.entity';

export const PATIENT_REPOSITORY_TOKEN = Symbol('IPatientRepository');

/** `lastVisitAt` is when their newest report was registered. Null: none yet. */
export type ListedPatient = Patient & { lastVisitAt: Date | null };

export interface IPatientRepository {
  findById(id: string, labId: string): Promise<Patient | null>;
  /** The latest visit first, so a regular patient who is here today is at the top. */
  findPage(labId: string, search: string | undefined, page: PageRequest): Promise<Page<ListedPatient>>;
  findByPatientNumber(labId: string, patientNumber: string): Promise<Patient | null>;
  generateNextPatientNumber(labId: string): Promise<string>;
  save(patient: Patient): Promise<Patient>;
  create(data: Partial<Patient>): Promise<Patient>;
  softDelete(id: string, labId: string): Promise<boolean>;
}
