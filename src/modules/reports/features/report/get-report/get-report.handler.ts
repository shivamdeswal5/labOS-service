import { Inject, Injectable } from '@nestjs/common';
import { GetReportQuery } from './get-report.query';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import {
  IReportRepository,
  REPORT_REPOSITORY_TOKEN,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import {
  IInvoiceRepository,
  INVOICE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import {
  IDoctorRepository,
  DOCTOR_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import {
  IOutsourcedTestRepository,
  OUTSOURCED_TEST_REPOSITORY_TOKEN,
} from 'src/modules/referrals/domain/outsourced/interfaces/outsourced-test-repository.interface';
import type { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import type { ReferringDoctor } from 'src/modules/referrals/domain/doctor/referring-doctor.entity';
import { type PrintedOutsourcedTest, toPrintedOutsourcedTest } from 'src/modules/reports/domain/report/printed-outsourced-test';
import { EntityNotFoundException } from 'src/modules/shared/domain/exceptions/entity-not-found.exception';

export type DetailedReport = Report & {
  invoice: Invoice | null;
  refByDoctor: ReferringDoctor | null;
  outsourcedTests: PrintedOutsourcedTest[];
};

@Injectable()
export class GetReportHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
    @Inject(DOCTOR_REPOSITORY_TOKEN)
    private readonly doctorRepository: IDoctorRepository,
    @Inject(OUTSOURCED_TEST_REPOSITORY_TOKEN)
    private readonly outsourcedTestRepository: IOutsourcedTestRepository,
  ) { }

  /** The report with everything its pages show and print. */
  async execute(query: GetReportQuery): Promise<DetailedReport> {
    const report = await this.reportRepository.findById(query.reportId, query.labId);
    if (!report) {
      throw new EntityNotFoundException('Report', query.reportId);
    }

    const [invoice, refByDoctor, outsourcedTests] = await Promise.all([
      this.invoiceRepository.findByReportId(query.reportId, query.labId),
      report.refByDoctorId
        ? this.doctorRepository.findById(report.refByDoctorId, query.labId)
        : null,
      this.outsourcedTestRepository.findPrintable(query.labId, query.reportId),
    ]);

    return Object.assign(report, { invoice, refByDoctor, outsourcedTests: outsourcedTests.map(toPrintedOutsourcedTest) });
  }
}
