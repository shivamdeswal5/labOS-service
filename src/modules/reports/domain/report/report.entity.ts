import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import {
  ReportStatusEnum,
  ReportStatusEnumMapper,
} from './enums/report-status.enum';
import {
  SampleStatusEnum,
  SampleStatusEnumMapper,
} from './enums/sample-status.enum';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import { Patient } from '../patient/patient.entity';
import { ReportValue } from './report-value.entity';
import { ReportAmendment } from './report-amendment.entity';
import { ReportPanel } from './report-panel.entity';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { labDate } from 'src/modules/shared/domain/lab-day';
import { ageOn } from '../patient/patient-age';
import type { CriticalResult } from './critical-results';
import type { PrintedPatient } from './printed-patient';
import { type PrintedPanel, type PrintedParameter, toPrintedPanel } from './printed-panel';
import { ReportNotSignedYetException } from './exceptions/report-not-signed-yet.exception';
import { ReportShareLinkExpiredException } from './exceptions/report-share-link-expired.exception';

/** How long a patient's link works after the report is signed, amended or renewed. */
const SHARE_LINK_LIFETIME_MS = 90 * 24 * 60 * 60 * 1000;

@Entity('reports')
@Index(['labId', 'reportNumber'], { unique: true })
@Index(['labId', 'patientId'])
@Index(['labId', 'status', 'finalizedAt'])
@Index(['shareToken'], { unique: true })
export class Report extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'uuid', name: 'patient_id' })
  patientId: string;

  @ManyToOne(() => Patient, (patient) => patient.reports, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @Column({ type: 'varchar', length: 50, name: 'report_number' })
  reportNumber: string;

  @Column({ type: 'uuid', name: 'ref_by_doctor_id', nullable: true })
  refByDoctorId: string | null;

  @Column({
    type: 'smallint',
    transformer: createEnumTransformer(ReportStatusEnumMapper, ReportStatusEnum),
    default: 0,
  })
  status: ReportStatusEnum;

  @Column({
    type: 'smallint',
    name: 'sample_status',
    transformer: createEnumTransformer(SampleStatusEnumMapper, SampleStatusEnum),
    default: 0,
  })
  sampleStatus: SampleStatusEnum;

  @Column({ type: 'text', name: 'rejection_reason', nullable: true })
  rejectionReason: string | null;

  @Column({ type: 'timestamptz', name: 'sample_collected_at', nullable: true })
  sampleCollectedAt: Date | null;

  @Column({ type: 'timestamptz', name: 'results_entered_at', nullable: true })
  resultsEnteredAt: Date | null;

  @Column({ type: 'timestamptz', name: 'finalized_at', nullable: true })
  finalizedAt: Date | null;

  /** Profile of the person who signed the report: who finalized it, or who last amended it. */
  @Column({ type: 'uuid', name: 'finalized_by', nullable: true })
  finalizedBy: string | null;

  @ManyToOne(() => Profile, { nullable: true })
  @JoinColumn({ name: 'finalized_by' })
  signer: Profile | null;

  @Column({ type: 'timestamptz', name: 'delivered_at', nullable: true })
  deliveredAt: Date | null;

  @Column({ type: 'text', nullable: true })
  remarks: string | null;

  /** The panels (names, units, reference ranges) exactly as they were when the report was signed. Null until signed. */
  @Column({ type: 'jsonb', name: 'signed_panels', nullable: true })
  signedPanels: PrintedPanel[] | null;

  /** The patient's details exactly as they were when the report was signed. Null until signed. */
  @Column({ type: 'jsonb', name: 'signed_patient', nullable: true })
  signedPatient: PrintedPatient | null;

  /** The results that are critical now. Null when there are none. */
  @Column({ type: 'jsonb', name: 'critical_results', nullable: true })
  criticalResults: CriticalResult[] | null;

  /** When the doctor was told about `criticalResults`. Null while somebody still has to phone. */
  @Column({ type: 'timestamptz', name: 'critical_told_at', nullable: true })
  criticalToldAt: Date | null;

  @Column({ type: 'uuid', name: 'critical_told_by', nullable: true })
  criticalToldBy: string | null;

  /** The member of staff who phoned. */
  @ManyToOne(() => Profile, { nullable: true })
  @JoinColumn({ name: 'critical_told_by' })
  criticalCaller: Profile | null;

  @Column({ type: 'varchar', length: 64, name: 'share_token', unique: true })
  shareToken: string;

  @Column({ type: 'timestamptz', name: 'share_expires_at', nullable: true })
  shareExpiresAt: Date | null;

  @Column({ type: 'text', name: 'pdf_url', nullable: true })
  pdfUrl: string | null;

  @DeleteDateColumn({ type: 'timestamptz', name: 'deleted_at', nullable: true })
  deletedAt: Date | null;

  @OneToMany(() => ReportPanel, (rp) => rp.report, { cascade: true, eager: true })
  reportPanels: ReportPanel[];

  @OneToMany(() => ReportValue, (rv) => rv.report, { cascade: ['update'], eager: true })
  values: ReportValue[];

  @OneToMany(() => ReportAmendment, (amendment) => amendment.report)
  amendments: ReportAmendment[];

  /** The panels to show and print: as signed, or the lab's current ones while the report is a draft. */
  printedPanels(): PrintedPanel[] {
    if (this.signedPanels) return this.signedPanels;
    const patient = this.printedPatient();
    return (this.reportPanels ?? []).filter(({ panel }) => panel).map(({ panel }) => toPrintedPanel(panel, patient));
  }

  /** The patient to show and print: as signed, or the current record while the report is a draft. */
  printedPatient(): PrintedPatient {
    if (this.signedPatient) return this.signedPatient;
    const { name, patientNumber, sex, dateOfBirth } = this.patient;
    return { name, patientNumber, sex, age: ageOn(dateOfBirth, labDate(this.sampleCollectedAt ?? this.createdAt ?? new Date())) };
  }

  /** What the API returns. Patient and panels are the printed ones, so no screen can show others than the signed report. */
  toJSON() {
    const { criticalCaller, ...saved } = this;
    if (!this.patient) return saved;
    return {
      ...saved,
      criticalToldByName: criticalCaller?.fullName ?? null,
      patient: { ...this.patient, ...this.printedPatient() },
      reportPanels: this.printedPanels().map((panel) => ({
        reportId: this.id,
        panelId: panel.id,
        // Not printed, so not part of the signed copy: how long the test takes, for the due time.
        panel: { ...panel, tatMinutes: this.reportPanels?.find(({ panelId }) => panelId === panel.id)?.panel?.tatMinutes ?? null },
      })),
    };
  }

  /** The parameter a result belongs to. Results for anything not on this report are refused. */
  parameterOf(parameterId: string): PrintedParameter {
    const parameter = this.printedPanels()
      .flatMap((panel) => panel.sections)
      .flatMap((section) => section.parameters)
      .find(({ id }) => id === parameterId);
    if (!parameter) {
      throw new DomainValidationException('A result was sent for a test that is not on this report');
    }
    return parameter;
  }

  /** Keeps what is critical now and returns what was not before. Another critical result has to be told again. */
  recordCriticalResults(results: CriticalResult[]): CriticalResult[] {
    const known = this.criticalResults ?? [];
    const added = results.filter(({ parameterName, value }) => !known.some((one) => one.parameterName === parameterName && one.value === value));
    this.criticalResults = results.length > 0 ? results : null;
    if (added.length > 0 || results.length === 0) {
      this.criticalToldAt = null;
      this.criticalToldBy = null;
      this.criticalCaller = null;
    }
    return added;
  }

  /** The first call counts: a second press must not change who phoned, or when. */
  recordDoctorTold(caller: Profile, now: Date): { criticalToldAt: Date; criticalToldByName: string } {
    if (!this.criticalResults) {
      throw new DomainValidationException('This report has no critical result');
    }
    if (!this.criticalToldAt || !this.criticalCaller) {
      this.criticalToldAt = now;
      this.criticalToldBy = caller.id;
      this.criticalCaller = caller;
    }
    return { criticalToldAt: this.criticalToldAt, criticalToldByName: this.criticalCaller.fullName };
  }

  /** Lets the patient's link work for the full period again, counted from `now`. The link itself stays the same. */
  renewShareLink(now: Date): Date {
    if (this.status !== ReportStatusEnum.FINALIZED) {
      throw new ReportNotSignedYetException();
    }
    this.shareExpiresAt = new Date(now.getTime() + SHARE_LINK_LIFETIME_MS);
    return this.shareExpiresAt;
  }

  /** Guards every public (share link) endpoint: only a signed report with a live link may be read by a patient. */
  ensureReadableByPatient(now: Date): void {
    if (this.shareExpiresAt && this.shareExpiresAt < now) {
      throw new ReportShareLinkExpiredException();
    }
    if (this.status !== ReportStatusEnum.FINALIZED) {
      throw new ReportNotSignedYetException();
    }
  }
}
