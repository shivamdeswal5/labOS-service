import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Profile } from 'src/modules/labs/domain/profile/profile.entity';
import { Report } from 'src/modules/reports/domain/report/report.entity';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import {
  OutsourcedTestStatusEnum,
  OutsourcedTestStatusEnumMapper,
} from './enums/outsourced-test-status.enum';

@Entity('outsourced_tests')
@Index(['labId', 'reportId'])
@Index(['labId', 'status'])
@Index(['labId', 'referenceLabName'])
export class OutsourcedTest extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'uuid', name: 'report_id' })
  reportId: string;

  @ManyToOne(() => Report, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'report_id' })
  report: Report;

  @Column({ type: 'text', name: 'test_name' })
  testName: string;

  @Column({ type: 'text', name: 'reference_lab_name' })
  referenceLabName: string;

  @Column({
    type: 'smallint',
    transformer: createEnumTransformer(
      OutsourcedTestStatusEnumMapper,
      OutsourcedTestStatusEnum,
    ),
    default: 0,
  })
  status: OutsourcedTestStatusEnum;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  cost: number | null;

  @Column({ type: 'timestamptz', name: 'sent_at', nullable: true })
  sentAt: Date | null;

  @Column({ type: 'timestamptz', name: 'received_at', nullable: true })
  receivedAt: Date | null;

  /** Profile of the person who typed in the result, after checking the name on the other lab's report. */
  @Column({ type: 'uuid', name: 'received_by', nullable: true })
  receivedBy: string | null;

  @ManyToOne(() => Profile, { nullable: true })
  @JoinColumn({ name: 'received_by' })
  receiver: Profile | null;

  /** Internal. Never printed or sent to the patient. */
  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** The referral laboratory's findings, printed on the patient's report. */
  @Column({ type: 'text', name: 'result_summary', nullable: true })
  resultSummary: string | null;

  @Column({ type: 'varchar', length: 100, name: 'courier_name', nullable: true })
  courierName: string | null;

  @Column({ type: 'varchar', length: 100, name: 'courier_tracking_number', nullable: true })
  courierTrackingNumber: string | null;

  @Column({ type: 'varchar', length: 100, name: 'reference_lab_report_id', nullable: true })
  referenceLabReportId: string | null;
}
