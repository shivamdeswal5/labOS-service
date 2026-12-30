import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Patient } from 'src/modules/reports/domain/patient/patient.entity';
import { IPatientRepository, type ListedPatient } from 'src/modules/reports/domain/patient/interfaces/patient.repository.interface';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { offsetOf, type Page, type PageRequest } from 'src/modules/shared/domain/common/page';
import { containing } from 'src/modules/shared/infrastructure/database/queries/list-queries';
import { labDate } from 'src/modules/shared/domain/lab-day';

@Injectable()
export class PatientRepository implements IPatientRepository {
  constructor(
    @InjectRepository(Patient)
    private readonly patientRepo: Repository<Patient>,
  ) { }

  async findById(id: string, labId: string): Promise<Patient | null> {
    return this.patientRepo.findOne({
      where: { id, labId },
    });
  }

  async findPage(labId: string, search: string | undefined, page: PageRequest): Promise<Page<ListedPatient>> {
    const query = this.patientRepo.createQueryBuilder('patient').where('patient.lab_id = :labId', { labId });
    if (search) {
      query.andWhere('(patient.name ILIKE :search OR patient.phone ILIKE :search OR patient.patient_number ILIKE :search)', {
        search: containing(search),
      });
    }

    const total = await query.getCount();
    const { entities, raw } = await query
      .leftJoin(
        (visits) =>
          visits
            .select('report.patient_id', 'patient_id')
            .addSelect('MAX(report.created_at)', 'last_visit_at')
            .from(Report, 'report')
            .where('report.lab_id = :labId')
            .groupBy('report.patient_id'),
        'visit',
        'visit.patient_id = patient.id',
      )
      .addSelect('visit.last_visit_at', 'lastVisitAt')
      .orderBy('COALESCE(visit.last_visit_at, patient.created_at)', 'DESC')
      .addOrderBy('patient.id')
      .offset(offsetOf(page, total))
      .limit(page.limit)
      .getRawAndEntities<{ lastVisitAt: Date | null }>();

    return { data: entities.map((patient, index) => Object.assign(patient, { lastVisitAt: raw[index].lastVisitAt })), total };
  }

  async findByPatientNumber(labId: string, patientNumber: string): Promise<Patient | null> {
    return this.patientRepo.findOne({
      where: { labId, patientNumber },
    });
  }

  async generateNextPatientNumber(labId: string): Promise<string> {
    const datePrefix = `P-${labDate(new Date()).replaceAll('-', '')}`;

    const count = await this.patientRepo
      .createQueryBuilder('patient')
      .where('patient.lab_id = :labId', { labId })
      .andWhere('patient.patient_number LIKE :prefix', { prefix: `${datePrefix}-%` })
      .getCount();

    let seq = count + 1;
    let candidate = `${datePrefix}-${String(seq).padStart(4, '0')}`;

    while (await this.patientRepo.findOne({ where: { labId, patientNumber: candidate } })) {
      seq++;
      candidate = `${datePrefix}-${String(seq).padStart(4, '0')}`;
    }

    return candidate;
  }

  async save(patient: Patient): Promise<Patient> {
    return this.patientRepo.save(patient);
  }

  async create(data: Partial<Patient>): Promise<Patient> {
    const patient = this.patientRepo.create(data);
    return this.patientRepo.save(patient);
  }

  async softDelete(id: string, labId: string): Promise<boolean> {
    const result = await this.patientRepo.softDelete({ id, labId });
    return (result.affected ?? 0) > 0;
  }
}
