import { labDate, startOfLabDay, startOfLabMonth } from 'src/modules/shared/domain/lab-day';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type SelectQueryBuilder } from 'typeorm';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import {
  IReportRepository,
  type DoctorActivity,
  type FindReportsFilter,
  type WorkListEntry,
  type WorkSummary,
} from 'src/modules/reports/domain/report/interfaces/report.repository.interface';
import { ReportStatusEnum, ReportStatusEnumMapper } from 'src/modules/reports/domain/report/enums/report-status.enum';
import { offsetOf, type Page, type PageRequest } from 'src/modules/shared/domain/common/page';
import { containing, fetchPage } from 'src/modules/shared/infrastructure/database/queries/list-queries';

interface WorkListRow {
  id: string;
  dueAt: Date | null;
  entered: string;
  expected: string;
  isAbnormal: boolean;
}

/** Counted from taking the sample, for the slowest test that has a time. */
const DUE_AT = `(SELECT COALESCE(report.sample_collected_at, report.created_at) + MAX(tp.tat_minutes) * INTERVAL '1 minute'
  FROM report_panels rp JOIN test_panels tp ON tp.id = rp.panel_id WHERE rp.report_id = report.id)`;
const ENTERED_RESULTS = '(SELECT COUNT(*) FROM report_values rv WHERE rv.report_id = report.id)';
const EXPECTED_RESULTS = `(SELECT COUNT(*) FROM report_panels rp JOIN panel_sections ps ON ps.panel_id = rp.panel_id
  JOIN panel_parameters pp ON pp.section_id = ps.id WHERE rp.report_id = report.id)`;
const HAS_ABNORMAL_RESULT = 'EXISTS (SELECT 1 FROM report_values rv WHERE rv.report_id = report.id AND rv.is_out_of_range)';
const MATCHES_SEARCH = `(report.report_number ILIKE :search
  OR replace(report.signed_patient->>'name', ' ', '') ILIKE :search
  OR EXISTS (SELECT 1 FROM patients p WHERE p.id = report.patient_id AND (replace(p.name, ' ', '') ILIKE :search
             OR replace(p.phone, ' ', '') ILIKE :search OR p.patient_number ILIKE :search))
  OR EXISTS (SELECT 1 FROM referring_doctors d WHERE d.id = report.ref_by_doctor_id AND replace(d.name, ' ', '') ILIKE :search)
  OR EXISTS (SELECT 1 FROM report_panels rp JOIN test_panels tp ON tp.id = rp.panel_id
             WHERE rp.report_id = report.id AND replace(tp.name, ' ', '') ILIKE :search))`;

@Injectable()
export class ReportRepository implements IReportRepository {
  constructor(
    @InjectRepository(Report)
    private readonly reportRepo: Repository<Report>,
  ) { }

  async findById(id: string, labId: string): Promise<Report | null> {
    return this.reportRepo.findOne({
      where: { id, labId },
      relations: {
        patient: true,
        reportPanels: { panel: { sections: { parameters: true } } },
        values: { parameter: true },
        amendments: true,
        signer: true,
        criticalCaller: true,
      },
    });
  }

  async findByShareToken(token: string): Promise<Report | null> {
    return this.reportRepo.findOne({
      where: { shareToken: token },
      relations: {
        patient: true,
        reportPanels: { panel: { sections: { parameters: true } } },
        values: { parameter: true },
        signer: true,
      },
    });
  }

  private filterReports(labId: string, { status, search, isAbnormalOnly, doctorId }: FindReportsFilter): SelectQueryBuilder<Report> {
    const query = this.reportRepo.createQueryBuilder('report').where('report.lab_id = :labId', { labId });
    if (status) query.andWhere('report.status = :status', { status: ReportStatusEnumMapper[status] });
    if (doctorId) query.andWhere('report.ref_by_doctor_id = :doctorId', { doctorId });
    if (isAbnormalOnly) query.andWhere(HAS_ABNORMAL_RESULT);
    if (search) query.andWhere(MATCHES_SEARCH, { search: containing(search.replace(/\s/g, '')) });
    return query;
  }

  async countByStatus(labId: string, filter: Omit<FindReportsFilter, 'status'>): Promise<Record<ReportStatusEnum, number>> {
    const rows = await this.filterReports(labId, filter)
      .select('report.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('report.status')
      .getRawMany<{ status: number; count: string }>();
    const countOf = (status: ReportStatusEnum) => Number(rows.find((row) => row.status === ReportStatusEnumMapper[status])?.count ?? 0);
    return { DRAFT: countOf(ReportStatusEnum.DRAFT), FINALIZED: countOf(ReportStatusEnum.FINALIZED) };
  }

  async findWorkList(labId: string, filter: FindReportsFilter, page: PageRequest): Promise<Page<WorkListEntry>> {
    const total = await this.filterReports(labId, filter).getCount();
    if (total === 0) return { data: [], total };

    // Which reports are on this page is settled first, so patients and tests are read for those alone.
    const rows = await this.filterReports(labId, filter)
      .select('report.id', 'id')
      .addSelect(`CASE WHEN report.status = 0 THEN ${DUE_AT} END`, 'dueAt')
      .addSelect(ENTERED_RESULTS, 'entered')
      .addSelect(EXPECTED_RESULTS, 'expected')
      .addSelect(HAS_ABNORMAL_RESULT, 'isAbnormal')
      .orderBy('report.status')
      .addOrderBy('"dueAt"', 'ASC', 'NULLS LAST')
      .addOrderBy('report.finalized_at', 'DESC')
      .addOrderBy('report.created_at')
      .addOrderBy('report.id')
      .offset(offsetOf(page, total))
      .limit(page.limit)
      .getRawMany<WorkListRow>();

    const reports = await this.reportRepo
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.patient', 'patient')
      .leftJoinAndSelect('report.reportPanels', 'reportPanels')
      .leftJoinAndSelect('reportPanels.panel', 'panel')
      .where({ id: In(rows.map(({ id }) => id)) })
      .getMany();
    const reportById = new Map(reports.map((report) => [report.id, report]));

    const data = rows.flatMap(({ id, dueAt, entered, expected, isAbnormal }) => {
      const report = reportById.get(id);
      // Deleted between the two reads.
      if (!report) return [];
      return { report, dueAt, enteredResultCount: Number(entered), expectedResultCount: Number(expected), hasAbnormalResult: isAbnormal };
    });
    return { data, total };
  }

  async findDoctorsToPhone(labId: string): Promise<Report[]> {
    return this.reportRepo
      .createQueryBuilder('report')
      .innerJoinAndSelect('report.patient', 'patient')
      .where('report.lab_id = :labId', { labId })
      .andWhere('report.critical_results IS NOT NULL AND report.critical_told_at IS NULL')
      .orderBy('report.resultsEnteredAt')
      .getMany();
  }

  async summarizeWork(labId: string, now: Date): Promise<WorkSummary> {
    const openReports = this.filterReports(labId, { status: ReportStatusEnum.DRAFT })
      .select(DUE_AT, 'due_at')
      .addSelect(ENTERED_RESULTS, 'entered')
      .addSelect(EXPECTED_RESULTS, 'expected');
    const [open, signedToday] = await Promise.all([
      this.reportRepo.manager
        .createQueryBuilder()
        .select('COUNT(*)', 'toFinish')
        .addSelect('COUNT(*) FILTER (WHERE due_at < :now)', 'late')
        .addSelect('COUNT(*) FILTER (WHERE entered > 0 AND entered >= expected)', 'readyToSign')
        .from(`(${openReports.getQuery()})`, 'open_report')
        .setParameters({ ...openReports.getParameters(), now })
        .getRawOne<Record<Exclude<keyof WorkSummary, 'signedToday'>, string>>(),
      this.filterReports(labId, { status: ReportStatusEnum.FINALIZED })
        .andWhere('report.finalized_at >= :startOfDay', { startOfDay: startOfLabDay(now) })
        .getCount(),
    ]);
    return { toFinish: Number(open?.toFinish), late: Number(open?.late), readyToSign: Number(open?.readyToSign), signedToday };
  }

  async summarizeByDoctor(labId: string, now: Date): Promise<DoctorActivity[]> {
    const isThisMonth = 'report.created_at >= :thisMonth';
    const isTimed = `report.finalized_at >= :thisMonth AND ${DUE_AT} IS NOT NULL`;
    const rows = await this.reportRepo
      .createQueryBuilder('report')
      .select('report.ref_by_doctor_id', 'doctorId')
      .addSelect(`COUNT(DISTINCT report.patient_id) FILTER (WHERE ${isThisMonth})`, 'patientsThisMonth')
      .addSelect(`COUNT(DISTINCT report.patient_id) FILTER (WHERE report.created_at >= :lastMonth AND NOT ${isThisMonth})`, 'patientsLastMonth')
      .addSelect('MAX(report.created_at)', 'lastPatientAt')
      .addSelect('COUNT(*) FILTER (WHERE report.status = :draft)', 'waitingReportCount')
      .addSelect(`COUNT(*) FILTER (WHERE ${isTimed})`, 'timedReportCount')
      .addSelect(`COUNT(*) FILTER (WHERE ${isTimed} AND report.finalized_at <= ${DUE_AT})`, 'onTimeReportCount')
      .where('report.lab_id = :labId AND report.ref_by_doctor_id IS NOT NULL', { labId })
      .groupBy('report.ref_by_doctor_id')
      .setParameters({
        thisMonth: startOfLabMonth(now),
        lastMonth: startOfLabMonth(now, 1),
        draft: ReportStatusEnumMapper[ReportStatusEnum.DRAFT],
      })
      .getRawMany<Record<keyof DoctorActivity, string> & { lastPatientAt: Date }>();

    return rows.map((row) => ({
      doctorId: row.doctorId,
      lastPatientAt: row.lastPatientAt,
      patientsThisMonth: Number(row.patientsThisMonth),
      patientsLastMonth: Number(row.patientsLastMonth),
      waitingReportCount: Number(row.waitingReportCount),
      timedReportCount: Number(row.timedReportCount),
      onTimeReportCount: Number(row.onTimeReportCount),
    }));
  }

  async findByPatientId(labId: string, patientId: string, page: PageRequest): Promise<Page<Report>> {
    const query = this.reportRepo
      .createQueryBuilder('report')
      .leftJoinAndSelect('report.patient', 'patient')
      .leftJoinAndSelect('report.reportPanels', 'reportPanels')
      .leftJoinAndSelect('reportPanels.panel', 'panel')
      .leftJoinAndSelect('report.values', 'values')
      .leftJoinAndSelect('values.parameter', 'parameter')
      .where('report.lab_id = :labId', { labId })
      .andWhere('report.patient_id = :patientId', { patientId })
      .orderBy('report.createdAt', 'DESC');
    return fetchPage(query, page);
  }

  async hasReportNumber(labId: string, reportNumber: string): Promise<boolean> {
    return this.reportRepo.existsBy({ labId, reportNumber });
  }

  async generateNextReportNumber(labId: string): Promise<string> {
    const datePrefix = `R-${labDate(new Date()).replaceAll('-', '')}`;

    const count = await this.reportRepo
      .createQueryBuilder('report')
      .where('report.lab_id = :labId', { labId })
      .andWhere('report.report_number LIKE :prefix', { prefix: `${datePrefix}-%` })
      .getCount();

    let seq = count + 1;
    let candidate = `${datePrefix}-${String(seq).padStart(4, '0')}`;

    while (await this.reportRepo.findOne({ where: { labId, reportNumber: candidate } })) {
      seq++;
      candidate = `${datePrefix}-${String(seq).padStart(4, '0')}`;
    }

    return candidate;
  }

  async save(report: Report): Promise<Report> {
    return this.reportRepo.save(report);
  }

  async create(data: Partial<Report>): Promise<Report> {
    const report = this.reportRepo.create(data);
    return this.reportRepo.save(report);
  }

  async softDelete(id: string, labId: string): Promise<boolean> {
    const result = await this.reportRepo.softDelete({ id, labId });
    return (result.affected ?? 0) > 0;
  }
}
