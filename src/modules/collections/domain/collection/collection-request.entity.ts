import { Entity, Column, Index, OneToMany } from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { SexEnum, SexEnumMapper } from 'src/modules/shared/domain/enums/sex.enum';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import {
  CollectionStatusEnum,
  CollectionStatusEnumMapper,
} from './enums/collection-status.enum';
import { CollectionSample } from './collection-sample.entity';
import { PaymentMethodEnum, PaymentMethodEnumMapper } from 'src/modules/billing/domain/invoice/enums/payment-method.enum';
import { DomainValidationException } from 'src/modules/shared/domain/exceptions/domain-validation.exception';
import { EntityConflictException } from 'src/modules/shared/domain/exceptions/entity-conflict.exception';

export interface TakenSamples {
  samples: { specimen: string; barcode: string }[];
  /** Only asked when a test needs fasting. */
  isFastingConfirmed?: boolean;
  advanceAmount?: number;
  advanceMethod?: PaymentMethodEnum;
}

@Entity('collection_requests')
@Index(['labId', 'requestNumber'], { unique: true })
@Index(['labId', 'preferredDate'])
@Index(['labId', 'status'])
@Index(['labId', 'assignedPhlebotomistId'])
export class CollectionRequest extends BaseDomainEntity {
  @Column({ type: 'uuid', name: 'lab_id' })
  labId: string;

  @Column({ type: 'varchar', length: 50, name: 'request_number' })
  requestNumber: string;

  @Column({ type: 'uuid', name: 'patient_id', nullable: true })
  patientId: string | null;

  @Column({ type: 'text', name: 'patient_name' })
  patientName: string;

  @Column({ type: 'varchar', length: 20, name: 'patient_phone' })
  patientPhone: string;

  @Column({ type: 'text', name: 'patient_age', nullable: true })
  patientAge: string | null;

  @Column({
    type: 'smallint',
    name: 'patient_sex',
    transformer: createEnumTransformer(SexEnumMapper, SexEnum),
    default: 0,
  })
  patientSex: SexEnum;

  @Column({ type: 'text' })
  address: string;

  @Column({ type: 'date', name: 'preferred_date' })
  /** The calendar day at the lab, "2026-12-24": not a moment, so not a Date. */
  preferredDate: string;

  /** From and to on the 24-hour clock, "07:30-08:30", so it also sorts by time. */
  @Column({ type: 'varchar', length: 11, name: 'time_slot' })
  timeSlot: string;

  @Column({
    type: 'smallint',
    transformer: createEnumTransformer(
      CollectionStatusEnumMapper,
      CollectionStatusEnum,
    ),
    default: 0,
  })
  status: CollectionStatusEnum;

  @Column({
    type: 'uuid',
    name: 'assigned_phlebotomist_id',
    nullable: true,
  })
  assignedPhlebotomistId: string | null;

  @Column({
    type: 'text',
    name: 'assigned_phlebotomist_name',
    nullable: true,
  })
  assignedPhlebotomistName: string | null;

  @Column({
    type: 'boolean',
    name: 'is_fasting_required',
    default: false,
  })
  isFastingRequired: boolean;

  @Column({
    type: 'jsonb',
    name: 'test_names',
    default: '[]',
  })
  testNames: string[];

  @Column({ type: 'text', name: 'special_instructions', nullable: true })
  specialInstructions: string | null;

  @Column({ type: 'text', name: 'cancellation_reason', nullable: true })
  cancellationReason: string | null;

  @Column({ type: 'timestamptz', name: 'assigned_at', nullable: true })
  assignedAt: Date | null;

  @Column({ type: 'timestamptz', name: 'left_at', nullable: true })
  leftAt: Date | null;

  @Column({ type: 'timestamptz', name: 'cancelled_at', nullable: true })
  cancelledAt: Date | null;

  /** What the patient answered at the door. False: they had eaten. */
  @Column({ type: 'boolean', name: 'is_fasting_confirmed', nullable: true })
  isFastingConfirmed: boolean | null;

  /** Money taken at the door. It becomes a payment when the sample is registered. */
  @Column({ type: 'decimal', precision: 10, scale: 2, name: 'advance_amount', nullable: true })
  advanceAmount: number | null;

  @Column({
    type: 'smallint',
    name: 'advance_method',
    nullable: true,
    transformer: createEnumTransformer(PaymentMethodEnumMapper, PaymentMethodEnum),
  })
  advanceMethod: PaymentMethodEnum | null;

  @Column({
    type: 'timestamp with time zone',
    name: 'collected_at',
    nullable: true,
  })
  collectedAt: Date | null;

  @Column({
    type: 'timestamp with time zone',
    name: 'delivered_to_lab_at',
    nullable: true,
  })
  deliveredToLabAt: Date | null;

  @Column({ type: 'uuid', name: 'report_id', nullable: true })
  reportId: string | null;

  @OneToMany(() => CollectionSample, (sample) => sample.collectionRequest, {
    cascade: true,
    eager: true,
  })
  samples: CollectionSample[];

  assignTo(person: { id: string; name: string }, now: Date): void {
    this.requireStatus('Someone else can only be sent before the samples are taken', [
      CollectionStatusEnum.REQUESTED,
      CollectionStatusEnum.ASSIGNED,
      CollectionStatusEnum.IN_TRANSIT,
    ]);
    this.assignedPhlebotomistId = person.id;
    this.assignedPhlebotomistName = person.name;
    this.assignedAt = now;
    this.leftAt = null;
    this.status = CollectionStatusEnum.ASSIGNED;
  }

  leaveLab(now: Date): void {
    this.requireStatus('First choose who goes', [CollectionStatusEnum.ASSIGNED]);
    this.leftAt = now;
    this.status = CollectionStatusEnum.IN_TRANSIT;
  }

  takeSamples({ samples, isFastingConfirmed, advanceAmount, advanceMethod }: TakenSamples, now: Date): void {
    this.requireStatus('Samples can only be taken after someone has left for the visit', [CollectionStatusEnum.IN_TRANSIT]);
    const labels = samples.map(({ barcode }) => barcode.trim());
    if (labels.length === 0 || labels.some((label) => !label)) throw new DomainValidationException('Every tube needs a label number');
    if (new Set(labels).size < labels.length) throw new DomainValidationException('Two tubes have the same label number');
    if (this.isFastingRequired && isFastingConfirmed === undefined) throw new DomainValidationException('Ask the patient when they last ate');

    this.samples = samples.map(({ specimen }, index) =>
      Object.assign(new CollectionSample(), { collectionRequestId: this.id, specimen, barcode: labels[index], isMissing: false }),
    );
    this.isFastingConfirmed = isFastingConfirmed ?? null;
    this.advanceAmount = advanceAmount || null;
    this.advanceMethod = advanceAmount ? (advanceMethod ?? null) : null;
    this.collectedAt = now;
    this.status = CollectionStatusEnum.SAMPLE_COLLECTED;
  }

  arriveAtLab(missingSampleIds: string[], now: Date): void {
    this.requireStatus('The samples have not been taken yet', [CollectionStatusEnum.SAMPLE_COLLECTED]);
    for (const sample of this.samples) sample.isMissing = missingSampleIds.includes(sample.id);
    if (this.samples.every(({ isMissing }) => isMissing)) throw new DomainValidationException('Tick the tubes that arrived');
    this.deliveredToLabAt = now;
    this.status = CollectionStatusEnum.DELIVERED_TO_LAB;
  }

  cancel(reason: string, now: Date): void {
    this.requireStatus('A visit cannot be cancelled after the samples are taken', [
      CollectionStatusEnum.REQUESTED,
      CollectionStatusEnum.ASSIGNED,
      CollectionStatusEnum.IN_TRANSIT,
    ]);
    this.cancellationReason = reason;
    this.cancelledAt = now;
    this.status = CollectionStatusEnum.CANCELLED;
  }

  /** Links the visit to its report. A second registration would bill the patient twice. */
  register(reportId: string): void {
    if (this.reportId) throw new EntityConflictException('The sample of this home visit is already registered');
    this.requireStatus('The samples are not at the lab yet', [CollectionStatusEnum.DELIVERED_TO_LAB]);
    this.reportId = reportId;
  }

  private requireStatus(message: string, allowed: CollectionStatusEnum[]): void {
    if (this.status === CollectionStatusEnum.CANCELLED) throw new DomainValidationException('This visit is cancelled');
    if (!allowed.includes(this.status)) throw new DomainValidationException(message);
  }
}
