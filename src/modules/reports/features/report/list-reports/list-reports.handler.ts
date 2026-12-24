import { Inject, Injectable } from '@nestjs/common';
import { ListReportsQuery } from './list-reports.query';
import type { ListedReport } from './list-reports.response';
import type { ReferringDoctor } from 'src/modules/referrals/domain/doctor/referring-doctor.entity';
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

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class ListReportsHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
    @Inject(DOCTOR_REPOSITORY_TOKEN)
    private readonly doctorRepository: IDoctorRepository,
  ) {}

  async execute(query: ListReportsQuery): Promise<ListedReport[]> {
    let reports: Report[];
    if (query.patientId) {
      if (!UUID_REGEX.test(query.patientId)) {
        return [];
      }
      reports = await this.reportRepository.findByPatientId(query.labId, query.patientId);
    } else {
      reports = await this.reportRepository.findByLabId(query.labId, query.status);
    }

    const [invoices, doctors, expectedResultCounts] = await Promise.all([
      this.invoiceRepository.findByLabId(query.labId),
      this.doctorRepository.findByLabId(query.labId),
      this.reportRepository.countExpectedResults(query.labId),
    ]);

    const invoiceByReportId = new Map(invoices.map((invoice) => [invoice.reportId, invoice]));
    const doctorById = new Map<string | null, ReferringDoctor>(doctors.map((doctor) => [doctor.id, doctor]));

    return reports.map((report) =>
      Object.assign(report, {
        invoice: invoiceByReportId.get(report.id) ?? null,
        refByDoctor: doctorById.get(report.refByDoctorId) ?? null,
        expectedResultCount: expectedResultCounts.get(report.id) ?? 0,
      }),
    );
  }
}
