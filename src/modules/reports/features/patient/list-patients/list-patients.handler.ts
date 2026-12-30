import { Inject, Injectable } from '@nestjs/common';
import { ListPatientsQuery } from './list-patients.query';
import type { Page } from 'src/modules/shared/domain/common/page';
import {
  IPatientRepository,
  type ListedPatient,
  PATIENT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/patient/interfaces/patient.repository.interface';

@Injectable()
export class ListPatientsHandler {
  constructor(
    @Inject(PATIENT_REPOSITORY_TOKEN)
    private readonly patientRepository: IPatientRepository,
  ) { }

  async execute({ labId, dto }: ListPatientsQuery): Promise<Page<ListedPatient>> {
    return this.patientRepository.findPage(labId, dto.search, dto);
  }
}
