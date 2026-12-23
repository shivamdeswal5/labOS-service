import { Inject, Injectable } from '@nestjs/common';
import {
  ILabRepository,
  LAB_REPOSITORY_TOKEN,
} from 'src/modules/labs/domain/lab/interfaces/lab.repository.interface';
import {
  DOCTOR_REPOSITORY_TOKEN,
  IDoctorRepository,
} from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import {
  IOutsourcedTestRepository,
  OUTSOURCED_TEST_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';
import { GetSharedReportQuery } from './get-shared-report.query';
import { type SharedReportResponse, toSharedReportResponse } from './get-shared-report.response';

@Injectable()
export class GetSharedReportHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(LAB_REPOSITORY_TOKEN)
    private readonly labRepository: ILabRepository,
    @Inject(DOCTOR_REPOSITORY_TOKEN)
    private readonly doctorRepository: IDoctorRepository,
    @Inject(OUTSOURCED_TEST_REPOSITORY_TOKEN)
    private readonly outsourcedTestRepository: IOutsourcedTestRepository,
  ) {}

  async execute({ token }: GetSharedReportQuery): Promise<SharedReportResponse> {
    const report = await this.reportRepository.findByShareToken(token);
    if (!report) {
      throw new EntityNotFoundException('Report');
    }
    report.ensureReadableByPatient(new Date());

    const [lab, referringDoctor, outsourcedTests] = await Promise.all([
      this.labRepository.findById(report.labId),
      report.refByDoctorId ? this.doctorRepository.findById(report.refByDoctorId, report.labId) : null,
      this.outsourcedTestRepository.findPrintable(report.labId, report.id),
    ]);
    if (!lab) {
      throw new EntityNotFoundException('Laboratory');
    }

    return toSharedReportResponse(report, lab, referringDoctor, outsourcedTests);
  }
}
