import type { Page, PageRequest } from 'src/modules/shared/domain/common/page';
import { Report } from '../report.entity';
import { ReportStatusEnum } from '../enums/report-status.enum';

export const REPORT_REPOSITORY_TOKEN = Symbol('IReportRepository');

export interface FindReportsFilter {
  status?: ReportStatusEnum;
  /** Patient, phone, patient or report number, test or doctor. Spaces do not matter. */
  search?: string;
  isAbnormalOnly?: boolean;
  doctorId?: string;
}

/** A report in the work list, with how far it is. */
export interface WorkListEntry {
  report: Report;
  /** When the slowest test should be ready. Null: signed, or the lab set no time for these tests. */
  dueAt: Date | null;
  enteredResultCount: number;
  expectedResultCount: number;
  hasAbnormalResult: boolean;
}

export interface WorkSummary {
  toFinish: number;
  late: number;
  readyToSign: number;
  signedToday: number;
}

/** What one doctor sent the lab, and how the lab served them. */
export interface DoctorActivity {
  doctorId: string;
  patientsThisMonth: number;
  patientsLastMonth: number;
  lastPatientAt: Date;
  /** Reports the doctor is still waiting for. */
  waitingReportCount: number;
  /** Signed this month, for tests with a time to be ready in. */
  timedReportCount: number;
  onTimeReportCount: number;
}

export interface IReportRepository {
  findById(id: string, labId: string): Promise<Report | null>;
  findByShareToken(token: string): Promise<Report | null>;
  /** Unsigned reports first, the soonest due at the top; then signed ones, newest first. */
  findWorkList(labId: string, filter: FindReportsFilter, page: PageRequest): Promise<Page<WorkListEntry>>;
  countByStatus(labId: string, filter: Omit<FindReportsFilter, 'status'>): Promise<Record<ReportStatusEnum, number>>;
  summarizeWork(labId: string, now: Date): Promise<WorkSummary>;
  /** Reports with a critical result that no doctor was told about yet, the longest waiting first. */
  findDoctorsToPhone(labId: string): Promise<Report[]>;
  /** Only doctors who ever sent a patient. */
  summarizeByDoctor(labId: string, now: Date): Promise<DoctorActivity[]>;
  /** With every result, newest first. */
  findByPatientId(labId: string, patientId: string, page: PageRequest): Promise<Page<Report>>;
  hasReportNumber(labId: string, reportNumber: string): Promise<boolean>;
  generateNextReportNumber(labId: string): Promise<string>;
  save(report: Report): Promise<Report>;
  create(data: Partial<Report>): Promise<Report>;
  softDelete(id: string, labId: string): Promise<boolean>;
}
