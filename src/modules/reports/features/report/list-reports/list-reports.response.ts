import type { Invoice } from 'src/modules/billing/domain/invoice/invoice.entity';
import type { ReferringDoctor } from 'src/modules/referrals/domain/doctor/referring-doctor.entity';
import type { Report } from 'src/modules/reports/domain/report/report.entity';
import type { ReportStatusEnum } from 'src/modules/reports/domain/report/enums/report-status.enum';
import type { WorkListEntry, WorkSummary } from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import type { Page } from 'src/modules/shared/domain/common/page';

/** Only what a row shows. The results themselves come with the report. */
export function toReportListItem({ report, ...progress }: WorkListEntry, invoice: Invoice | undefined, doctor: ReferringDoctor | undefined) {
  const { name, patientNumber, age, sex } = report.printedPatient();
  return {
    id: report.id,
    reportNumber: report.reportNumber,
    status: report.status,
    createdAt: report.createdAt,
    finalizedAt: report.finalizedAt,
    ...progress,
    patient: { id: report.patientId, name, patientNumber, age, sex, phone: report.patient.phone },
    doctorName: doctor?.name ?? null,
    tests: (report.signedPanels ?? report.reportPanels.map(({ panel }) => panel)).map((panel) => ({ name: panel.name, specimens: panel.specimens })),
    /** Null: there is no bill. */
    amountDue: invoice?.amountDue() ?? null,
  };
}

export type ReportListItem = ReturnType<typeof toReportListItem>;

/** A critical result somebody still has to phone about. Without a doctor, the patient is phoned. */
export function toDoctorToPhone(report: Report, doctor: ReferringDoctor | undefined) {
  return {
    reportId: report.id,
    patientName: report.printedPatient().name,
    patientPhone: report.patient.phone,
    doctorId: report.refByDoctorId,
    doctorName: doctor?.name ?? null,
    doctorPhone: doctor?.phone ?? null,
    results: report.criticalResults ?? [],
  };
}

export interface ListReportsResponse extends Page<ReportListItem> {
  /** With the same search, before a status is chosen: the numbers on the tabs. */
  countByStatus: Record<ReportStatusEnum, number>;
  /** The whole lab, whatever is searched. */
  summary: WorkSummary;
  /** The whole lab, whatever is searched. The longest waiting first. */
  doctorsToPhone: ReturnType<typeof toDoctorToPhone>[];
}
