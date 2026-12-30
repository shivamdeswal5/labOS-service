import { Inject, Injectable } from '@nestjs/common';
import {
  IInvoiceRepository,
  INVOICE_REPOSITORY_TOKEN,
} from 'src/modules/billing/domain/invoice/interfaces/invoice-repository.interface';
import { DOCTOR_REPOSITORY_TOKEN, IDoctorRepository } from 'src/modules/referrals/domain/doctor/interfaces/doctor-repository.interface';
import { IReportRepository, REPORT_REPOSITORY_TOKEN } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { ListReportsQuery } from './list-reports.query';
import { type ListReportsResponse, toDoctorToPhone, toReportListItem } from './list-reports.response';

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

  /** Everything the Today page shows, in one answer. */
  async execute({ labId, dto }: ListReportsQuery): Promise<ListReportsResponse> {
    const { search, isAbnormalOnly, doctorId } = dto;
    const [{ data: entries, total }, countByStatus, summary, toPhone] = await Promise.all([
      this.reportRepository.findWorkList(labId, dto, dto),
      // Without the status: the number on each tab must not change with the tab that is open.
      this.reportRepository.countByStatus(labId, { search, isAbnormalOnly, doctorId }),
      this.reportRepository.summarizeWork(labId, new Date()),
      this.reportRepository.findDoctorsToPhone(labId),
    ]);

    const reports = entries.map(({ report }) => report);
    const doctorIds = [...reports, ...toPhone].flatMap(({ refByDoctorId }) => refByDoctorId ?? []);
    const [invoices, doctors] = await Promise.all([
      this.invoiceRepository.findByReportIds(reports.map(({ id }) => id), labId),
      this.doctorRepository.findByIds(doctorIds, labId),
    ]);

    const data = entries.map((entry) =>
      toReportListItem(
        entry,
        invoices.find(({ reportId }) => reportId === entry.report.id),
        doctors.find(({ id }) => id === entry.report.refByDoctorId),
      ),
    );
    const doctorsToPhone = toPhone.map((report) => toDoctorToPhone(report, doctors.find(({ id }) => id === report.refByDoctorId)));
    return { data, total, countByStatus, summary, doctorsToPhone };
  }
}
