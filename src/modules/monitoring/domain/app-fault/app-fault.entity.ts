import { Column, Entity } from 'typeorm';
import { BaseDomainEntity } from 'src/modules/shared/domain/base.entity';
import { createEnumTransformer } from 'src/modules/shared/infrastructure/database/transformers/enum.transformer';
import { FaultSourceEnum, FaultSourceEnumMapper } from './enums/fault-source.enum';

/** A fault in our own code, counted each time it happens. Holds no patient details: see `cleanFault`. */
@Entity('app_faults')
export class AppFault extends BaseDomainEntity {
  @Column({ type: 'varchar', length: 64, unique: true })
  fingerprint: string;

  @Column({ type: 'smallint', transformer: createEnumTransformer(FaultSourceEnumMapper, FaultSourceEnum) })
  source: FaultSourceEnum;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'text' })
  stack: string;

  @Column({ type: 'text' })
  path: string;

  @Column({ type: 'text', nullable: true })
  browser: string | null;

  /** The lab where it happened last. Null when nobody was signed in. */
  @Column({ type: 'uuid', name: 'lab_id', nullable: true })
  labId: string | null;

  @Column({ type: 'integer', name: 'times_seen', default: 1 })
  timesSeen: number;

  @Column({ type: 'timestamptz', name: 'last_seen_at' })
  lastSeenAt: Date;

  /** Set when we fixed it. Cleared when it happens again. */
  @Column({ type: 'timestamptz', name: 'resolved_at', nullable: true })
  resolvedAt: Date | null;
}
