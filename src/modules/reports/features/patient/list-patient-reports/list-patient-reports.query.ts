import type { PageRequest } from 'src/modules/shared/domain/common/page';

export class ListPatientReportsQuery {
  constructor(
    public readonly labId: string,
    public readonly patientId: string,
    public readonly page: PageRequest,
  ) {}
}
