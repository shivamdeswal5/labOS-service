import { Inject, Injectable } from '@nestjs/common';
import { IInvoiceRepository, INVOICE_REPOSITORY_TOKEN } from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { IReportRepository, REPORT_REPOSITORY_TOKEN } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import type { Report } from 'src/modules/reports/domain/report/report.entity';
import type { Page } from 'src/modules/shared/domain/common/page';
import { ListPatientReportsQuery } from './list-patient-reports.query';

/** `amountDue` is null when no bill was made. */
export type PatientReport = Report & { amountDue: number | null };

@Injectable()
export class ListPatientReportsHandler {
  constructor(
    @Inject(REPORT_REPOSITORY_TOKEN)
    private readonly reportRepository: IReportRepository,
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly invoiceRepository: IInvoiceRepository,
  ) {}

  /** One patient's reports with every result, for their history and how results changed, and what they still have to pay. */
  async execute({ labId, patientId, page }: ListPatientReportsQuery): Promise<Page<PatientReport>> {
    const { data: reports, total } = await this.reportRepository.findByPatientId(labId, patientId, page);
    const invoices = await this.invoiceRepository.findByReportIds(reports.map(({ id }) => id), labId);
    const data = reports.map((report) =>
      Object.assign(report, { amountDue: invoices.find(({ reportId }) => reportId === report.id)?.amountDue() ?? null }),
    );
    return { data, total };
  }
}
